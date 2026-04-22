package pipelines

import (
	"bytes"
	"context"
	"encoding/json"
	"net/http"
	"os"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/google/uuid"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

type Handler struct{ db *pgxpool.Pool }

func NewHandler(db *pgxpool.Pool) *Handler { return &Handler{db: db} }

type CreateRequest struct {
	Name  string      `json:"name"`
	Graph interface{} `json:"graph"`
}

type UpdateRequest struct {
	Name     string      `json:"name"`
	Graph    interface{} `json:"graph"`
	Message  string      `json:"message"`
	AuthorID string      `json:"author_id"`
}

type DeployRequest struct {
	Shadow bool `json:"shadow"`
}

// Create handles POST /v1/orgs/:orgId/projects/:projectId/pipelines
func (h *Handler) Create(w http.ResponseWriter, r *http.Request) {
	projectID := chi.URLParam(r, "projectId")

	var req CreateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON")
		return
	}

	var graphJSON []byte
	if s, ok := req.Graph.(string); ok {
		graphJSON = []byte(s)
	} else {
		graphJSON, _ = json.Marshal(req.Graph)
	}
	log.Info().Str("graph", string(graphJSON)).Msg("creating pipeline with graph")

	id := uuid.NewString()
	err := h.db.QueryRow(context.Background(), `
		INSERT INTO "Pipeline" (id, name, graph, "projectId", status)
		VALUES ($1, $2, $3::json, $4, 'DRAFT')
		RETURNING id
	`, id, req.Name, string(graphJSON), projectID).Scan(&id)
	if err != nil {
		log.Error().Err(err).Msg("pipeline create failed in database")
		writeError(w, http.StatusInternalServerError, "create failed: " + err.Error())
		return
	}

	writeJSON(w, http.StatusCreated, map[string]interface{}{"ok": true, "data": map[string]string{"id": id}})
}

// List handles GET /v1/orgs/:orgId/projects/:projectId/pipelines
func (h *Handler) List(w http.ResponseWriter, r *http.Request) {
	projectID := chi.URLParam(r, "projectId")

	rows, err := h.db.Query(context.Background(), `
		SELECT p.id, p.name, p.status, p.version, p.graph,
		       (SELECT COUNT(*) FROM "PipelineRun" pr WHERE pr."pipelineId" = p.id) AS run_count,
		       (SELECT MAX(pr."startedAt") FROM "PipelineRun" pr WHERE pr."pipelineId" = p.id) AS last_run_at
		FROM "Pipeline" p WHERE p."projectId" = $1
		ORDER BY p.name ASC
	`, projectID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "query failed")
		return
	}
	defer rows.Close()

	type Row struct {
		ID        string      `json:"id"`
		Name      string      `json:"name"`
		Status    string      `json:"status"`
		Version   int         `json:"version"`
		Graph     interface{} `json:"graph"`
		RunCount  int         `json:"run_count"`
		LastRunAt *time.Time  `json:"last_run_at"`
	}

	pipelines := []Row{}
	for rows.Next() {
		var p Row
		rows.Scan(&p.ID, &p.Name, &p.Status, &p.Version, &p.Graph, &p.RunCount, &p.LastRunAt)
		pipelines = append(pipelines, p)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": pipelines})
}

// Update handles PUT /v1/orgs/:orgId/projects/:projectId/pipelines/:pipelineId
func (h *Handler) Update(w http.ResponseWriter, r *http.Request) {
	pipelineID := chi.URLParam(r, "pipelineId")

	var req UpdateRequest
	if err := json.NewDecoder(r.Body).Decode(&req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON")
		return
	}

	var graphJSON []byte
	if s, ok := req.Graph.(string); ok {
		graphJSON = []byte(s)
	} else {
		graphJSON, _ = json.Marshal(req.Graph)
	}

	// Get current version
	var currentVersion int
	var currentGraph []byte
	err := h.db.QueryRow(context.Background(), `
		SELECT version, graph FROM "Pipeline" WHERE id = $1
	`, pipelineID).Scan(&currentVersion, &currentGraph)
	if err != nil {
		writeError(w, http.StatusNotFound, "pipeline not found")
		return
	}

	// Check if graph changed
	if bytes.Equal(currentGraph, graphJSON) {
		writeJSON(w, http.StatusOK, map[string]interface{}{
			"ok":   true,
			"data": map[string]interface{}{"version": currentVersion, "changed": false},
		})
		return
	}

	newVersion := currentVersion + 1

	// Compute simple diff (before/after graph)
	diff, _ := json.Marshal(map[string]interface{}{
		"before": json.RawMessage(currentGraph),
		"after":  json.RawMessage(graphJSON),
	})

	tx, err := h.db.Begin(context.Background())
	if err != nil {
		writeError(w, http.StatusInternalServerError, "transaction failed")
		return
	}
	defer tx.Rollback(context.Background())

	_, err = tx.Exec(context.Background(), `
		UPDATE "Pipeline" SET graph = $1::json, version = $2 WHERE id = $3
	`, string(graphJSON), newVersion, pipelineID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "update failed")
		return
	}

	// Store commit
	authorID := req.AuthorID
	if authorID == "" {
		authorID = "system"
	}
	commitID := uuid.NewString()
	_, err = tx.Exec(context.Background(), `
		INSERT INTO "PipelineCommit" (id, "pipelineId", version, diff, message, "authorId")
		VALUES ($1, $2, $3, $4::json, $5, $6)
	`, commitID, pipelineID, newVersion, string(diff), req.Message, authorID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "commit storage failed: "+err.Error())
		return
	}

	if err := tx.Commit(context.Background()); err != nil {
		writeError(w, http.StatusInternalServerError, "commit failed")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok":   true,
		"data": map[string]interface{}{"version": newVersion, "changed": true},
	})
}

// Deploy handles POST /v1/.../pipelines/:pipelineId/deploy
func (h *Handler) Deploy(w http.ResponseWriter, r *http.Request) {
	pipelineID := chi.URLParam(r, "pipelineId")
	projectID := chi.URLParam(r, "projectId")

	var req DeployRequest
	json.NewDecoder(r.Body).Decode(&req)

	if !req.Shadow {
		h.db.Exec(context.Background(), `
			UPDATE "Pipeline" SET status = 'ACTIVE' WHERE id = $1
		`, pipelineID)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok": true,
		"data": map[string]interface{}{
			"pipeline_id": pipelineID,
			"project_id":  projectID,
			"shadow":      req.Shadow,
			"deployed_at": time.Now(),
		},
	})
}

// Runs handles GET /v1/.../pipelines/:pipelineId/runs
func (h *Handler) Runs(w http.ResponseWriter, r *http.Request) {
	pipelineID := chi.URLParam(r, "pipelineId")

	rows, err := h.db.Query(context.Background(), `
		SELECT id, "signalId", status, "startedAt", "finishedAt", "durationMs", error, shadow
		FROM "PipelineRun"
		WHERE "pipelineId" = $1
		ORDER BY "startedAt" DESC
		LIMIT 50
	`, pipelineID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "query failed")
		return
	}
	defer rows.Close()

	type RunRow struct {
		ID         string     `json:"id"`
		SignalID   string     `json:"signal_id"`
		Status     string     `json:"status"`
		StartedAt  time.Time  `json:"started_at"`
		FinishedAt *time.Time `json:"finished_at"`
		DurationMs *int       `json:"duration_ms"`
		Error      *string    `json:"error"`
		Shadow     bool       `json:"shadow"`
	}

	var runs []RunRow
	for rows.Next() {
		var rr RunRow
		rows.Scan(&rr.ID, &rr.SignalID, &rr.Status,
			&rr.StartedAt, &rr.FinishedAt, &rr.DurationMs,
			&rr.Error, &rr.Shadow)
		runs = append(runs, rr)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": runs})
}

// Commits handles GET /v1/.../pipelines/:pipelineId/commits
func (h *Handler) Commits(w http.ResponseWriter, r *http.Request) {
	pipelineID := chi.URLParam(r, "pipelineId")

	rows, err := h.db.Query(context.Background(), `
		SELECT id, version, message, "authorId", "createdAt"
		FROM "PipelineCommit"
		WHERE "pipelineId" = $1
		ORDER BY version DESC
	`, pipelineID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "query failed")
		return
	}
	defer rows.Close()

	type CommitRow struct {
		ID        string    `json:"id"`
		Version   int       `json:"version"`
		Message   *string   `json:"message"`
		AuthorID  string    `json:"author_id"`
		CreatedAt time.Time `json:"created_at"`
	}

	var commits []CommitRow
	for rows.Next() {
		var c CommitRow
		rows.Scan(&c.ID, &c.Version, &c.Message, &c.AuthorID, &c.CreatedAt)
		commits = append(commits, c)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": commits})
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

func pipelineEngineURL() string {
	u := os.Getenv("PIPELINE_ENGINE_URL")
	if u == "" {
		return "http://localhost:8084"
	}
	return u
}
