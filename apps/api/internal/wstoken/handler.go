package wstoken

import (
	"context"
	"encoding/json"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Handler struct{ db *pgxpool.Pool }

func NewHandler(db *pgxpool.Pool) *Handler { return &Handler{db: db} }

// Issue handles POST /v1/orgs/:orgId/projects/:projectId/ws-token
// Issues a one-time WebSocket auth token valid for 60 seconds.
func (h *Handler) Issue(w http.ResponseWriter, r *http.Request) {
	projectID := chi.URLParam(r, "projectId")
	// userID from JWT context
	userID := r.Context().Value("user_id")
	if userID == nil {
		userID = "unknown"
	}

	token := uuid.NewString()
	expiresAt := time.Now().Add(60 * time.Second)

	_, err := h.db.Exec(context.Background(), `
		INSERT INTO "WsToken" (token, "userId", "projectId", "expiresAt")
		VALUES ($1, $2, $3, $4)
	`, token, userID, projectID, expiresAt)
	if err != nil {
		http.Error(w, "internal error", http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	json.NewEncoder(w).Encode(map[string]interface{}{
		"ok":         true,
		"token":      token,
		"expires_at": expiresAt,
	})
}
