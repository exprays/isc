package labs

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
)

type Handler struct{ db *pgxpool.Pool }

func NewHandler(db *pgxpool.Pool) *Handler { return &Handler{db: db} }

// ─── Sessions ─────────────────────────────────────────────────────────────────

func (h *Handler) CreateSession(w http.ResponseWriter, r *http.Request) {
	projectID := chi.URLParam(r, "projectId")
	orgID     := chi.URLParam(r, "orgId")

	var req struct {
		Name           string `json:"name"`
		PipelineID     string `json:"pipeline_id"`
		IncludeHistory bool   `json:"include_history"`
	}
	json.NewDecoder(r.Body).Decode(&req)

	// Check session limit per plan
	var sessionCount int
	h.db.QueryRow(r.Context(), `
		SELECT COUNT(*) FROM "LabSession"
		WHERE "orgId" = $1 AND status = 'active'
	`, orgID).Scan(&sessionCount)

	// Get org plan
	var plan string
	h.db.QueryRow(r.Context(), `
		SELECT plan FROM "Organization" WHERE id = $1
	`, orgID).Scan(&plan)

	limits := map[string]int{"FREE": 1, "BUILDER": 3, "SCALE": 10}
	if limit, ok := limits[plan]; ok && sessionCount >= limit {
		writeError(w, http.StatusPaymentRequired, "session limit reached for your plan")
		return
	}

	// Fork pipeline graph
	var forkedGraph interface{}
	if req.PipelineID != "" {
		h.db.QueryRow(r.Context(), `
			SELECT graph FROM "Pipeline" WHERE id = $1
		`, req.PipelineID).Scan(&forkedGraph)
	}

	graphJSON, _ := json.Marshal(forkedGraph)

	var id string
	err := h.db.QueryRow(r.Context(), `
		INSERT INTO "LabSession"
		  (name, "orgId", "projectId", "pipelineId", "forkedGraph", "includeHistory")
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id
	`, req.Name, orgID, projectID, req.PipelineID, graphJSON, req.IncludeHistory).Scan(&id)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "create session failed")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]interface{}{"ok": true, "data": map[string]string{"id": id}})
}

func (h *Handler) ListSessions(w http.ResponseWriter, r *http.Request) {
	orgID := chi.URLParam(r, "orgId")

	rows, err := h.db.Query(r.Context(), `
		SELECT id, name, status, "pipelineId", "createdAt", "shareToken"
		FROM "LabSession"
		WHERE "orgId" = $1
		ORDER BY "createdAt" DESC
	`, orgID)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "query failed")
		return
	}
	defer rows.Close()

	type Row struct {
		ID         string      `json:"id"`
		Name       string      `json:"name"`
		Status     string      `json:"status"`
		PipelineID *string     `json:"pipeline_id"`
		CreatedAt  time.Time   `json:"created_at"`
		ShareToken *string     `json:"share_token"`
	}
	var sessions []Row
	for rows.Next() {
		var s Row
		rows.Scan(&s.ID, &s.Name, &s.Status, &s.PipelineID, &s.CreatedAt, &s.ShareToken)
		sessions = append(sessions, s)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": sessions})
}

func (h *Handler) GetSession(w http.ResponseWriter, r *http.Request) {
	sessionID := chi.URLParam(r, "sessionId")

	var s struct {
		ID             string          `json:"id"`
		Name           string          `json:"name"`
		Status         string          `json:"status"`
		PipelineID     *string         `json:"pipeline_id"`
		ForkedGraph    json.RawMessage `json:"forked_graph"`
		IncludeHistory bool            `json:"include_history"`
		ShareToken     *string         `json:"share_token"`
		CreatedAt      time.Time       `json:"created_at"`
	}
	err := h.db.QueryRow(r.Context(), `
		SELECT id, name, status, "pipelineId", "forkedGraph",
		       "includeHistory", "shareToken", "createdAt"
		FROM "LabSession" WHERE id = $1
	`, sessionID).Scan(
		&s.ID, &s.Name, &s.Status, &s.PipelineID, &s.ForkedGraph,
		&s.IncludeHistory, &s.ShareToken, &s.CreatedAt,
	)
	if err != nil {
		writeError(w, http.StatusNotFound, "session not found")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": s})
}

// ─── Share ────────────────────────────────────────────────────────────────────

func (h *Handler) IssueShareToken(w http.ResponseWriter, r *http.Request) {
	sessionID := chi.URLParam(r, "sessionId")

	b := make([]byte, 24)
	rand.Read(b)
	token := hex.EncodeToString(b)

	h.db.Exec(r.Context(), `
		UPDATE "LabSession" SET "shareToken" = $1 WHERE id = $2
	`, token, sessionID)

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok":          true,
		"share_token": token,
		"share_url":   "https://app.isc.dev/labs/shared/" + token,
	})
}

func (h *Handler) GetSharedSession(w http.ResponseWriter, r *http.Request) {
	token := chi.URLParam(r, "token")

	var sessionID, name string
	err := h.db.QueryRow(r.Context(), `
		SELECT id, name FROM "LabSession" WHERE "shareToken" = $1
	`, token).Scan(&sessionID, &name)
	if err != nil {
		writeError(w, http.StatusNotFound, "shared session not found")
		return
	}

	// Return read-only session data + lab signals
	rows, _ := h.db.Query(r.Context(), `
		SELECT id, source, type, payload, "traceId", "emittedAt", "ingestedAt"
		FROM "LabSignal"
		WHERE "sessionId" = $1
		ORDER BY "ingestedAt" DESC
		LIMIT 100
	`, sessionID)
	defer rows.Close()

	var signals []interface{}
	for rows.Next() {
		var sig struct {
			ID         string      `json:"id"`
			Source     string      `json:"source"`
			Type       string      `json:"type"`
			Payload    interface{} `json:"payload"`
			TraceID    string      `json:"trace_id"`
			EmittedAt  time.Time   `json:"emitted_at"`
			IngestedAt time.Time   `json:"ingested_at"`
		}
		rows.Scan(&sig.ID, &sig.Source, &sig.Type, &sig.Payload,
			&sig.TraceID, &sig.EmittedAt, &sig.IngestedAt)
		signals = append(signals, sig)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok": true,
		"data": map[string]interface{}{
			"session_id": sessionID,
			"name":       name,
			"signals":    signals,
			"read_only":  true,
		},
	})
}

// ─── Replay ───────────────────────────────────────────────────────────────────

func (h *Handler) Replay(w http.ResponseWriter, r *http.Request) {
	projectID := chi.URLParam(r, "projectId")
	sessionID := chi.URLParam(r, "sessionId")

	var req struct {
		Since   string  `json:"since"`    // ISO 8601
		Speed   float64 `json:"speed"`   // 1, 3, 5, 10
		TraceID string  `json:"trace_id"` // if set, replay causal chain
	}
	json.NewDecoder(r.Body).Decode(&req)

	if req.Speed == 0 {
		req.Speed = 1
	}

	since := time.Now().Add(-24 * time.Hour)
	if req.Since != "" {
		if t, err := time.Parse(time.RFC3339, req.Since); err == nil {
			since = t
		}
	}

	// SSE streaming for replay
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	flusher, ok := w.(http.Flusher)
	if !ok {
		writeError(w, http.StatusInternalServerError, "streaming not supported")
		return
	}

	var signals []struct {
		ID         string      `json:"id"`
		Source     string      `json:"source"`
		Type       string      `json:"type"`
		Payload    interface{} `json:"payload"`
		TraceID    string      `json:"trace_id"`
		ParentID   *string     `json:"parent_id"`
		Tags       []string    `json:"tags"`
		EmittedAt  time.Time   `json:"emitted_at"`
		IngestedAt time.Time   `json:"ingested_at"`
	}

	var rows interface{ Next() bool; Scan(...interface{}) error; Close() }
	var err error

	if req.TraceID != "" {
		rows, err = h.db.Query(r.Context(), `
			SELECT id, source, type, payload, "traceId", "parentId",
			       tags, "emittedAt", "ingestedAt"
			FROM "Signal"
			WHERE "traceId" = $1 AND "projectId" = $2
			ORDER BY "emittedAt" ASC
		`, req.TraceID, projectID)
	} else {
		rows, err = h.db.Query(r.Context(), `
			SELECT id, source, type, payload, "traceId", "parentId",
			       tags, "emittedAt", "ingestedAt"
			FROM "Signal"
			WHERE "projectId" = $1 AND "ingestedAt" >= $2
			ORDER BY "ingestedAt" ASC
			LIMIT 500
		`, projectID, since)
	}
	if err != nil {
		return
	}
	defer rows.Close()

	for rows.Next() {
		var s struct {
			ID         string      `json:"id"`
			Source     string      `json:"source"`
			Type       string      `json:"type"`
			Payload    interface{} `json:"payload"`
			TraceID    string      `json:"trace_id"`
			ParentID   *string     `json:"parent_id"`
			Tags       []string    `json:"tags"`
			EmittedAt  time.Time   `json:"emitted_at"`
			IngestedAt time.Time   `json:"ingested_at"`
		}
		rows.Scan(&s.ID, &s.Source, &s.Type, &s.Payload,
			&s.TraceID, &s.ParentID, &s.Tags, &s.EmittedAt, &s.IngestedAt)
		signals = append(signals, s)
	}

	// Stream with simulated timing
	baseDelay := time.Second / time.Duration(req.Speed)

	for _, sig := range signals {
		select {
		case <-r.Context().Done():
			return
		default:
		}

		b, _ := json.Marshal(sig)
		fmt.Fprintf(w, "data: %s\n\n", b)
		flusher.Flush()

		// Apply chaos if session has a profile
		var chaos struct {
			DropRate  float64
			DelayMs   int
			Enabled   bool
		}
		h.db.QueryRow(r.Context(), `
			SELECT "dropRate", "delayMs", enabled
			FROM "ChaosProfile" WHERE "sessionId" = $1
		`, sessionID).Scan(&chaos.DropRate, &chaos.DelayMs, &chaos.Enabled)

		delay := baseDelay
		if chaos.Enabled && chaos.DelayMs > 0 {
			delay += time.Duration(chaos.DelayMs) * time.Millisecond
		}
		time.Sleep(delay)
	}

	fmt.Fprintf(w, "data: {\"type\":\"replay_end\"}\n\n")
	flusher.Flush()
}

// ─── Chaos ────────────────────────────────────────────────────────────────────

func (h *Handler) UpsertChaos(w http.ResponseWriter, r *http.Request) {
	sessionID := chi.URLParam(r, "sessionId")

	var req struct {
		DropRate   float64 `json:"drop_rate"`
		DelayMs    int     `json:"delay_ms"`
		CorruptRate float64 `json:"corrupt_rate"`
		Enabled    bool    `json:"enabled"`
	}
	json.NewDecoder(r.Body).Decode(&req)

	// Clamp values
	clamp := func(v float64) float64 {
		if v < 0 { return 0 }
		if v > 1 { return 1 }
		return v
	}
	req.DropRate    = clamp(req.DropRate)
	req.CorruptRate = clamp(req.CorruptRate)

	h.db.Exec(r.Context(), `
		INSERT INTO "ChaosProfile" ("sessionId", "dropRate", "delayMs", "corruptRate", enabled)
		VALUES ($1, $2, $3, $4, $5)
		ON CONFLICT ("sessionId") DO UPDATE
		  SET "dropRate" = $2, "delayMs" = $3, "corruptRate" = $4, enabled = $5
	`, sessionID, req.DropRate, req.DelayMs, req.CorruptRate, req.Enabled)

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true})
}

func (h *Handler) GetChaos(w http.ResponseWriter, r *http.Request) {
	sessionID := chi.URLParam(r, "sessionId")

	var chaos struct {
		DropRate    float64 `json:"drop_rate"`
		DelayMs     int     `json:"delay_ms"`
		CorruptRate float64 `json:"corrupt_rate"`
		Enabled     bool    `json:"enabled"`
	}
	h.db.QueryRow(r.Context(), `
		SELECT "dropRate", "delayMs", "corruptRate", enabled
		FROM "ChaosProfile" WHERE "sessionId" = $1
	`, sessionID).Scan(&chaos.DropRate, &chaos.DelayMs, &chaos.CorruptRate, &chaos.Enabled)

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": chaos})
}

// ─── SIGIL ────────────────────────────────────────────────────────────────────

func (h *Handler) CreateAssertion(w http.ResponseWriter, r *http.Request) {
	sessionID := chi.URLParam(r, "sessionId")

	var req struct {
		Name           string `json:"name"`
		Yaml           string `json:"yaml"`
		AutoMode       bool   `json:"auto_mode"`
		AutoIntervalSec int   `json:"auto_interval_sec"`
	}
	json.NewDecoder(r.Body).Decode(&req)

	if req.AutoIntervalSec == 0 {
		req.AutoIntervalSec = 60
	}

	var id string
	err := h.db.QueryRow(r.Context(), `
		INSERT INTO "SigilAssertion"
		  (name, "sessionId", yaml, "autoMode", "autoIntervalSec")
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id
	`, req.Name, sessionID, req.Yaml, req.AutoMode, req.AutoIntervalSec).Scan(&id)
	if err != nil {
		writeError(w, http.StatusInternalServerError, "create assertion failed")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]interface{}{"ok": true, "data": map[string]string{"id": id}})
}

func (h *Handler) RunAssertion(w http.ResponseWriter, r *http.Request) {
	assertionID := chi.URLParam(r, "assertionId")
	// projectID   := chi.URLParam(r, "projectId") // currently unused

	var yamlContent string
	var sessionID string
	h.db.QueryRow(r.Context(), `
		SELECT yaml, "sessionId" FROM "SigilAssertion" WHERE id = $1
	`, assertionID).Scan(&yamlContent, &sessionID)

	spec, err := SigilParse(yamlContent)
	if err != nil {
		writeError(w, http.StatusBadRequest, "SIGIL parse error: "+err.Error())
		return
	}

	// Get recent lab signals for this session
	rows, _ := h.db.Query(r.Context(), `
		SELECT id, source, type, payload, "traceId", tags
		FROM "LabSignal"
		WHERE "sessionId" = $1
		ORDER BY "ingestedAt" DESC
		LIMIT 100
	`, sessionID)
	defer rows.Close()

	var allResults []interface{}

	for rows.Next() {
		var (
			id, source, sigType, traceID string
			payload interface{}
			tags    []string
		)
		rows.Scan(&id, &source, &sigType, &payload, &traceID, &tags)

		signal := map[string]interface{}{
			"id": id, "source": source, "type": sigType,
			"payload": payload, "trace_id": traceID, "tags": tags,
		}

		results := SigilEval(r.Context(), spec, signal)
		for _, res := range results {
			detail, _ := json.Marshal(res.Detail)
			h.db.Exec(r.Context(), `
				INSERT INTO "SigilResult" ("assertionId", "signalId", status, message, detail)
				VALUES ($1, $2, $3, $4, $5)
			`, assertionID, res.SignalID, res.Status, res.Message, detail)

			allResults = append(allResults, map[string]interface{}{
				"assertion_id": res.AssertionID,
				"signal_id":    res.SignalID,
				"status":       res.Status,
				"message":      res.Message,
			})
		}
	}

	status := "pass"
	for _, res := range allResults {
		if m, ok := res.(map[string]interface{}); ok {
			if m["status"] == "fail" || m["status"] == "error" {
				status = m["status"].(string)
				break
			}
		}
	}

	now := time.Now()
	h.db.Exec(r.Context(), `
		UPDATE "SigilAssertion"
		SET "lastRunAt" = $1, "lastStatus" = $2
		WHERE id = $3
	`, now, status, assertionID)

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok":      true,
		"status":  status,
		"results": allResults,
	})
}

func (h *Handler) ListAssertions(w http.ResponseWriter, r *http.Request) {
	sessionID := chi.URLParam(r, "sessionId")

	rows, _ := h.db.Query(r.Context(), `
		SELECT id, name, enabled, "autoMode", "autoIntervalSec",
		       "lastRunAt", "lastStatus", yaml
		FROM "SigilAssertion"
		WHERE "sessionId" = $1
		ORDER BY "createdAt" DESC
	`, sessionID)
	defer rows.Close()

	type Row struct {
		ID              string      `json:"id"`
		Name            string      `json:"name"`
		Enabled         bool        `json:"enabled"`
		AutoMode        bool        `json:"auto_mode"`
		AutoIntervalSec int         `json:"auto_interval_sec"`
		LastRunAt       interface{} `json:"last_run_at"`
		LastStatus      *string     `json:"last_status"`
		Yaml            string      `json:"yaml"`
	}
	var assertions []Row
	for rows.Next() {
		var a Row
		rows.Scan(&a.ID, &a.Name, &a.Enabled, &a.AutoMode,
			&a.AutoIntervalSec, &a.LastRunAt, &a.LastStatus, &a.Yaml)
		assertions = append(assertions, a)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": assertions})
}

// ─── Diff ─────────────────────────────────────────────────────────────────────

func (h *Handler) ComputeDiff(w http.ResponseWriter, r *http.Request) {
	sessionID := chi.URLParam(r, "sessionId")

	var req struct {
		BaseVersion int    `json:"base_version"`
		HeadVersion int    `json:"head_version"`
		PipelineID  string `json:"pipeline_id"`
		SignalID    string `json:"signal_id"` // for output diff
	}
	json.NewDecoder(r.Body).Decode(&req)

	// Get both graphs
	type Graph struct {
		Nodes []map[string]interface{} `json:"nodes"`
		Edges []map[string]interface{} `json:"edges"`
	}

	getGraph := func(version int) *Graph {
		var graphJSON []byte
		err := h.db.QueryRow(r.Context(), `
			SELECT diff->>'after' FROM "PipelineCommit"
			WHERE "pipelineId" = $1 AND version = $2
		`, req.PipelineID, version).Scan(&graphJSON)
		if err != nil {
			return nil
		}

		var g Graph
		json.Unmarshal(graphJSON, &g)
		return &g
	}

	base := getGraph(req.BaseVersion)
	head := getGraph(req.HeadVersion)

	// Node-level diff
	type NodeDiff struct {
		NodeID   string      `json:"node_id"`
		Change   string      `json:"change"` // "added"|"removed"|"modified"
		BaseConf interface{} `json:"base_config,omitempty"`
		HeadConf interface{} `json:"head_config,omitempty"`
	}

	baseNodes := map[string]map[string]interface{}{}
	headNodes := map[string]map[string]interface{}{}

	if base != nil {
		for _, n := range base.Nodes {
			if id, ok := n["id"].(string); ok {
				baseNodes[id] = n
			}
		}
	}
	if head != nil {
		for _, n := range head.Nodes {
			if id, ok := n["id"].(string); ok {
				headNodes[id] = n
			}
		}
	}

	var nodeDiffs []NodeDiff
	for id, bn := range baseNodes {
		if hn, ok := headNodes[id]; ok {
			bConf, _ := json.Marshal(bn["data"])
			hConf, _ := json.Marshal(hn["data"])
			if string(bConf) != string(hConf) {
				nodeDiffs = append(nodeDiffs, NodeDiff{
					NodeID: id, Change: "modified",
					BaseConf: bn["data"], HeadConf: hn["data"],
				})
			}
		} else {
			nodeDiffs = append(nodeDiffs, NodeDiff{NodeID: id, Change: "removed", BaseConf: bn["data"]})
		}
	}
	for id, hn := range headNodes {
		if _, ok := baseNodes[id]; !ok {
			nodeDiffs = append(nodeDiffs, NodeDiff{NodeID: id, Change: "added", HeadConf: hn["data"]})
		}
	}

	// Store diff
	nodeDiffsJSON, _ := json.Marshal(nodeDiffs)
	var diffID string
	h.db.QueryRow(r.Context(), `
		INSERT INTO "SessionDiff"
		  ("sessionId", "baseVersion", "headVersion", "nodeDiffs", "signalDiffs")
		VALUES ($1, $2, $3, $4, '[]')
		RETURNING id
	`, sessionID, req.BaseVersion, req.HeadVersion, nodeDiffsJSON).Scan(&diffID)

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok": true,
		"data": map[string]interface{}{
			"diff_id":    diffID,
			"node_diffs": nodeDiffs,
		},
	})
}

// ─── Snapshots ────────────────────────────────────────────────────────────────

func (h *Handler) ListSnapshots(w http.ResponseWriter, r *http.Request) {
	projectID := chi.URLParam(r, "projectId")

	rows, _ := h.db.Query(r.Context(), `
		SELECT s.id, s."pipelineId", s.range, s."storageUrl",
		       s."signalCount", s."createdAt", c.name as cron_name
		FROM "PipelineSnapshot" s
		LEFT JOIN "CronJob" c ON c.id = s."cronJobId"
		WHERE s."projectId" = $1
		ORDER BY s."createdAt" DESC
		LIMIT 50
	`, projectID)
	defer rows.Close()

	type Row struct {
		ID          string    `json:"id"`
		PipelineID  string    `json:"pipeline_id"`
		Range       string    `json:"range"`
		StorageURL  string    `json:"storage_url"`
		SignalCount int       `json:"signal_count"`
		CreatedAt   time.Time `json:"created_at"`
		CronName    *string   `json:"cron_name"`
	}
	var snapshots []Row
	for rows.Next() {
		var s Row
		rows.Scan(&s.ID, &s.PipelineID, &s.Range, &s.StorageURL,
			&s.SignalCount, &s.CreatedAt, &s.CronName)
		snapshots = append(snapshots, s)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": snapshots})
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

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

// These are imported from the sigil package — wired in main.go
var SigilParse func(string) (interface{}, error)
var SigilEval  func(ctx context.Context, spec interface{}, signal map[string]interface{}) []SigilResultShim

type SigilResultShim struct {
	AssertionID string
	SignalID    string
	Status      string
	Message     string
	Detail      map[string]interface{}
}
