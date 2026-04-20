package signals

import (
	"context"
	"encoding/json"
	"net/http"
	"strconv"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

type Handler struct{ db *pgxpool.Pool }

func NewHandler(db *pgxpool.Pool) *Handler { return &Handler{db: db} }

type Signal struct {
	ID         string      `json:"id"`
	Source     string      `json:"source"`
	Type       string      `json:"type"`
	SchemaV    string      `json:"schema_v"`
	Payload    interface{} `json:"payload"`
	TraceID    string      `json:"trace_id"`
	ParentID   *string     `json:"parent_id"`
	Tags       []string    `json:"tags"`
	EmittedAt  time.Time   `json:"emitted_at"`
	IngestedAt time.Time   `json:"ingested_at"`
}

// List handles GET /v1/orgs/:orgId/projects/:projectId/signals
func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	projectID := chi.URLParam(r, "projectId")

	limit := 50
	if l := r.URL.Query().Get("limit"); l != "" {
		if n, err := strconv.Atoi(l); err == nil && n > 0 && n <= 200 {
			limit = n
		}
	}

	source := r.URL.Query().Get("source")
	sigType := r.URL.Query().Get("type")

	// Default: last 1 hour
	since := time.Now().Add(-1 * time.Hour)
	if s := r.URL.Query().Get("since"); s != "" {
		if t, err := time.Parse(time.RFC3339, s); err == nil {
			since = t
		}
	}

	query := `
		SELECT id, source, type, "schemaV", payload, "traceId", "parentId",
		       tags, "emittedAt", "ingestedAt"
		FROM "Signal"
		WHERE "projectId" = $1
		  AND "ingestedAt" >= $2
		  AND ($3 = '' OR source = $3)
		  AND ($4 = '' OR type = $4)
		ORDER BY "ingestedAt" DESC
		LIMIT $5
	`

	rows, err := h.db.Query(context.Background(), query, projectID, since, source, sigType, limit)
	if err != nil {
		log.Error().Err(err).Msg("signals list query failed")
		writeError(w, http.StatusInternalServerError, "query failed")
		return
	}
	defer rows.Close()

	signals := []Signal{}
	for rows.Next() {
		var s Signal
		err := rows.Scan(&s.ID, &s.Source, &s.Type, &s.SchemaV,
			&s.Payload, &s.TraceID, &s.ParentID,
			&s.Tags, &s.EmittedAt, &s.IngestedAt)
		if err != nil {
			continue
		}
		signals = append(signals, s)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok":   true,
		"data": signals,
		"meta": map[string]interface{}{"count": len(signals), "limit": limit},
	})
}

// Get handles GET /v1/orgs/:orgId/projects/:projectId/signals/:signalId
func (h *Handler) Get(w http.ResponseWriter, r *http.Request) {
	signalID := chi.URLParam(r, "signalId")
	projectID := chi.URLParam(r, "projectId")

	var s Signal
	err := h.db.QueryRow(context.Background(), `
		SELECT id, source, type, "schemaV", payload, "traceId", "parentId",
		       tags, "emittedAt", "ingestedAt"
		FROM "Signal"
		WHERE id = $1 AND "projectId" = $2
	`, signalID, projectID).Scan(
		&s.ID, &s.Source, &s.Type, &s.SchemaV,
		&s.Payload, &s.TraceID, &s.ParentID,
		&s.Tags, &s.EmittedAt, &s.IngestedAt,
	)
	if err != nil {
		writeError(w, http.StatusNotFound, "signal not found")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": s})
}

// Trace handles GET /v1/.../signals/:signalId/trace
// Plan-gated depth: FREE=5, BUILDER=20, SCALE=100, S1=unlimited(-1)
func (h *Handler) Trace(w http.ResponseWriter, r *http.Request) {
	signalID := chi.URLParam(r, "signalId")
	projectID := chi.URLParam(r, "projectId")

	// TODO: resolve org plan from context and set maxDepth accordingly
	// For now default to FREE depth
	maxDepth := 5

	tree, err := h.buildTrace(context.Background(), signalID, projectID, maxDepth)
	if err != nil {
		writeError(w, http.StatusNotFound, "signal not found")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": tree})
}

type TraceNode struct {
	Signal   Signal      `json:"signal"`
	Children []TraceNode `json:"children"`
	Depth    int         `json:"depth"`
}

func (h *Handler) buildTrace(ctx context.Context, rootID, projectID string, maxDepth int) (*TraceNode, error) {
	var root Signal
	err := h.db.QueryRow(ctx, `
		SELECT id, source, type, "schemaV", payload, "traceId", "parentId",
		       tags, "emittedAt", "ingestedAt"
		FROM "Signal" WHERE id = $1 AND "projectId" = $2
	`, rootID, projectID).Scan(
		&root.ID, &root.Source, &root.Type, &root.SchemaV,
		&root.Payload, &root.TraceID, &root.ParentID,
		&root.Tags, &root.EmittedAt, &root.IngestedAt,
	)
	if err != nil {
		return nil, err
	}

	node := &TraceNode{Signal: root, Depth: 0}
	if maxDepth != 0 {
		h.fetchChildren(ctx, node, projectID, maxDepth, 1)
	}
	return node, nil
}

func (h *Handler) fetchChildren(ctx context.Context, node *TraceNode, projectID string, maxDepth, currentDepth int) {
	if maxDepth > 0 && currentDepth > maxDepth {
		return
	}

	rows, err := h.db.Query(ctx, `
		SELECT id, source, type, "schemaV", payload, "traceId", "parentId",
		       tags, "emittedAt", "ingestedAt"
		FROM "Signal"
		WHERE "parentId" = $1 AND "projectId" = $2
		ORDER BY "emittedAt" ASC
	`, node.Signal.ID, projectID)
	if err != nil {
		return
	}
	defer rows.Close()

	for rows.Next() {
		var s Signal
		if err := rows.Scan(&s.ID, &s.Source, &s.Type, &s.SchemaV,
			&s.Payload, &s.TraceID, &s.ParentID,
			&s.Tags, &s.EmittedAt, &s.IngestedAt); err != nil {
			continue
		}
		child := TraceNode{Signal: s, Depth: currentDepth}
		h.fetchChildren(ctx, &child, projectID, maxDepth, currentDepth+1)
		node.Children = append(node.Children, child)
	}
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
