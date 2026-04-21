package connectors

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"net/http"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Handler struct{ db *pgxpool.Pool }

func NewHandler(db *pgxpool.Pool) *Handler { return &Handler{db: db} }

type CreateRequest struct {
	Name         string            `json:"name"`
	Kind         string            `json:"kind"`
	Type         string            `json:"type"`
	Config       map[string]string `json:"config"`
	PluginBinary string            `json:"plugin_binary"`
}

// List handles GET /v1/orgs/:orgId/projects/:projectId/connectors
func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	projectID := chi.URLParam(r, "projectId")

	rows, err := h.db.Query(context.Background(), `
		SELECT id, name, kind, type, config, "healthStatus", "lastChecked",
		       "circuitState", "pluginBinary", "jsonSchema"
		FROM "Connector" WHERE "projectId" = $1
		ORDER BY name ASC
	`, projectID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "query failed")
		return
	}
	defer rows.Close()

	type ConnectorRow struct {
		ID           string      `json:"id"`
		Name         string      `json:"name"`
		Kind         string      `json:"kind"`
		Type         string      `json:"type"`
		Config       interface{} `json:"config"`
		HealthStatus string      `json:"health_status"`
		LastChecked  interface{} `json:"last_checked"`
		CircuitState string      `json:"circuit_state"`
		PluginBinary string      `json:"plugin_binary"`
		JsonSchema   interface{} `json:"json_schema"`
	}

	connectors := []ConnectorRow{}
	for rows.Next() {
		var c ConnectorRow
		rows.Scan(&c.ID, &c.Name, &c.Kind, &c.Type, &c.Config,
			&c.HealthStatus, &c.LastChecked, &c.CircuitState,
			&c.PluginBinary, &c.JsonSchema)
		connectors = append(connectors, c)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": connectors})
}

// Create handles POST /v1/orgs/:orgId/projects/:projectId/connectors
func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	projectID := chi.URLParam(r, "projectId")

	var req CreateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON")
		return
	}

	// Generate webhook secret for source connectors
	webhookSecret := ""
	webhookURL := ""
	if req.Kind == "SOURCE" {
		b := make([]byte, 32)
		rand.Read(b)
		webhookSecret = hex.EncodeToString(b)
		webhookURL = "https://connectors.isc.dev/webhooks/" // filled with ID after insert
	}

	configJSON, _ := json.Marshal(req.Config)

	var id string
	err := h.db.QueryRow(context.Background(), `
		INSERT INTO "Connector" (name, kind, type, config, "pluginBinary", "projectId", "secretRef")
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		RETURNING id
	`, req.Name, req.Kind, req.Type, configJSON, req.PluginBinary, projectID, webhookSecret).Scan(&id)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "insert failed")
		return
	}

	if webhookURL != "" {
		webhookURL += id
	}

	writeJSON(w, http.StatusCreated, map[string]interface{}{
		"ok": true,
		"data": map[string]interface{}{
			"id":             id,
			"webhook_url":    webhookURL,
			"webhook_secret": webhookSecret,
		},
	})
}

// Delete handles DELETE /v1/orgs/:orgId/projects/:projectId/connectors/:connectorId
func (h *Handler) Delete(w http.ResponseWriter, r *http.Request) {
	connectorID := chi.URLParam(r, "connectorId")
	projectID := chi.URLParam(r, "projectId")

	_, err := h.db.Exec(context.Background(), `
		DELETE FROM "Connector" WHERE id = $1 AND "projectId" = $2
	`, connectorID, projectID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "delete failed")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true})
}

// Health handles GET /v1/orgs/:orgId/projects/:projectId/connectors/:connectorId/health
func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	connectorID := chi.URLParam(r, "connectorId")

	// Simplified: counting recent attempts
	rows, err := h.db.Query(context.Background(), `
		SELECT status, COUNT(*) as count
		FROM "DeliveryAttempt"
		WHERE "connectorId" = $1
		  AND "createdAt" >= now() - interval '1 hour'
		GROUP BY status
	`, connectorID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "query failed")
		return
	}
	defer rows.Close()

	var circuitState, healthStatus string
	h.db.QueryRow(context.Background(), `
		SELECT "circuitState", "healthStatus" FROM "Connector" WHERE id = $1
	`, connectorID).Scan(&circuitState, &healthStatus)

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok": true,
		"data": map[string]interface{}{
			"circuit_state": circuitState,
			"health_status": healthStatus,
		},
	})
}

// Schema handles GET /v1/connectors/schema/:type
func (h *Handler) GetPluginSchema(w http.ResponseWriter, r *http.Request) {
	connType := chi.URLParam(r, "type")
	// Map type to binary name convention
	binaryMap := map[string]string{
		"github": "connector-github",
		"stripe": "connector-stripe",
		"slack":  "connector-slack",
		"http":   "connector-http",
	}
	binary, ok := binaryMap[connType]
	if !ok {
		writeError(w, http.StatusNotFound, "unknown connector type")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok":     true,
		"binary": binary,
		"data":   map[string]string{"type": connType},
	})
}

func writeJSON(w http.ResponseWriter, status int, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]interface{}{"ok": false, "error": msg})
}
