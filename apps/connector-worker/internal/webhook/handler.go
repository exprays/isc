package webhook

import (
	"encoding/json"
	"io"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"

	sdkconn "isc.dev/sdk-go/connector"
	"isc.dev/connector-worker/internal/manager"
	pb "isc.dev/proto/connector"
)

type Handler struct {
	db      *pgxpool.Pool
	manager *manager.Manager
}

func New(db *pgxpool.Pool, mgr *manager.Manager) *Handler {
	return &Handler{db: db, manager: mgr}
}

// Receive handles POST /webhooks/{connectorId}
// This is the ISC-generated webhook URL that external systems POST to.
func (h *Handler) Receive(w http.ResponseWriter, r *http.Request) {
	connectorID := chi.URLParam(r, "connectorId")

	// Load connector record
	var binaryName, secret string
	var config []byte
	err := h.db.QueryRow(r.Context(), `
		SELECT "pluginBinary", config, "secretRef"
		FROM "Connector" WHERE id = $1
	`, connectorID).Scan(&binaryName, &config, &secret)
	if err != nil {
		http.Error(w, "connector not found", http.StatusNotFound)
		return
	}

	body, err := io.ReadAll(io.LimitReader(r.Body, 1<<20))
	if err != nil {
		http.Error(w, "read error", http.StatusBadRequest)
		return
	}

	// Verify HMAC signature from source
	sig := r.Header.Get("X-Hub-Signature-256")
	if sig == "" {
		sig = r.Header.Get("X-Stripe-Signature")
	}
	if secret != "" && sig != "" {
		if !sdkconn.VerifyHMAC(body, sig, secret) {
			log.Warn().Str("connector", connectorID).Msg("webhook HMAC verification failed")
			http.Error(w, "invalid signature", http.StatusUnauthorized)
			return
		}
	}

	// Forward to plugin
	client, ok := h.manager.Get(connectorID)
	if !ok {
		_, err := h.manager.Load(connectorID, binaryName)
		if err != nil {
			log.Error().Err(err).Str("connector", connectorID).Msg("plugin load failed")
			http.Error(w, "plugin unavailable", http.StatusServiceUnavailable)
			return
		}
		client, _ = h.manager.Get(connectorID)
	}

	headers := map[string]string{}
	for k, v := range r.Header {
		if len(v) > 0 {
			headers[k] = v[0]
		}
	}

	resp, err := client.HandleWebhook(r.Context(), &pb.WebhookRequest{
		ConnectorId: connectorID,
		Headers:     headers,
		Body:        body,
	})
	if err != nil || !resp.Ok {
		log.Error().Err(err).Str("connector", connectorID).Msg("plugin webhook handler failed")
		http.Error(w, "handler error", http.StatusInternalServerError)
		return
	}

	w.WriteHeader(http.StatusOK)
	json.NewEncoder(w).Encode(map[string]bool{"ok": true})
}
