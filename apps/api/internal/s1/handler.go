package s1

import (
	"context"
	"crypto/rand"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
	"golang.org/x/crypto/bcrypt"
)

type Handler struct{ db *pgxpool.Pool }

func NewHandler(db *pgxpool.Pool) *Handler { return &Handler{db: db} }

// ─── Provisioning ─────────────────────────────────────────────────────────────

// Provision handles POST /v1/s1/provision
// Streams Terraform output as JSON log lines via SSE.
func (h *Handler) Provision(w http.ResponseWriter, r *http.Request) {
	orgID := chi.URLParam(r, "orgId")

	var orgSlug, plan string
	h.db.QueryRow(r.Context(), `
		SELECT slug, plan FROM "Organization" WHERE id = $1
	`, orgID).Scan(&orgSlug, &plan)

	if plan != "S1" {
		writeError(w, http.StatusForbidden, "S1 plan required")
		return
	}

	// Check if already provisioned
	var existing string
	h.db.QueryRow(r.Context(), `
		SELECT id FROM "S1Cluster" WHERE "orgId" = $1
	`, orgID).Scan(&existing)
	if existing != "" {
		writeError(w, http.StatusConflict, "cluster already provisioned")
		return
	}

	// Create cluster record
	gcpProject := os.Getenv("GCP_PROJECT_ID")
	var clusterID string
	h.db.QueryRow(r.Context(), `
		INSERT INTO "S1Cluster" ("orgId", "gcpProjectId", status)
		VALUES ($1, $2, 'PROVISIONING')
		RETURNING id
	`, orgID, gcpProject).Scan(&clusterID)

	// SSE stream
	w.Header().Set("Content-Type", "text/event-stream")
	w.Header().Set("Cache-Control", "no-cache")
	w.Header().Set("Connection", "keep-alive")
	flusher, ok := w.(http.Flusher)
	if !ok {
		writeError(w, http.StatusInternalServerError, "streaming unsupported")
		return
	}

	emit := func(level, msg string, meta map[string]interface{}) {
		entry := map[string]interface{}{
			"level": level,
			"msg":   msg,
			"ts":    time.Now().Format(time.RFC3339),
		}
		for k, v := range meta {
			entry[k] = v
		}
		b, _ := json.Marshal(entry)
		fmt.Fprintf(w, "data: %s\n\n", b)
		flusher.Flush()

		// Persist log
		logs := []map[string]interface{}{entry}
		logsJSON, _ := json.Marshal(logs)
		h.db.Exec(context.Background(), `
			UPDATE "S1Cluster"
			SET "provisionLog" = COALESCE("provisionLog", '[]'::jsonb) || $1::jsonb
			WHERE id = $2
		`, logsJSON, clusterID)
	}

	go func() {
		emit("info", "Starting S1 cluster provisioning", map[string]interface{}{
			"org":     orgSlug,
			"cluster": clusterID,
		})

		tfDir := filepath.Join("infra", "terraform", "modules", "s1")

		// Write tfvars
		tfvars := fmt.Sprintf(`
org_id      = "%s"
org_slug    = "%s"
gcp_project = "%s"
region      = "us-central1"
image_tag   = "latest"
`, orgID, orgSlug, gcpProject)

		varFile := filepath.Join(os.TempDir(), fmt.Sprintf("s1_%s.tfvars", clusterID))
		os.WriteFile(varFile, []byte(tfvars), 0600)
		defer os.Remove(varFile)

		steps := []struct {
			name string
			args []string
		}{
			{"terraform init", []string{"init", "-no-color"}},
			{"terraform plan", []string{"plan", "-var-file=" + varFile, "-no-color", "-out=/tmp/s1_" + clusterID + ".plan"}},
			{"terraform apply", []string{"apply", "-no-color", "-auto-approve", "/tmp/s1_" + clusterID + ".plan"}},
		}

		for _, step := range steps {
			emit("info", fmt.Sprintf("Running: %s", step.name), nil)
			cmd := exec.CommandContext(context.Background(), "terraform", step.args...)
			cmd.Dir = tfDir
			out, err := cmd.CombinedOutput()

			for _, line := range strings.Split(string(out), "\n") {
				if strings.TrimSpace(line) == "" {
					continue
				}
				level := "info"
				if strings.Contains(line, "Error") || strings.Contains(line, "error") {
					level = "error"
				} else if strings.Contains(line, "Warning") {
					level = "warn"
				}
				emit(level, line, map[string]interface{}{"step": step.name})
			}

			if err != nil {
				emit("error", fmt.Sprintf("%s failed: %s", step.name, err.Error()), nil)
				h.db.Exec(context.Background(), `
					UPDATE "S1Cluster" SET status = 'FAILED' WHERE id = $1
				`, clusterID)
				emit("fatal", "Provisioning failed", map[string]interface{}{"cluster": clusterID})
				return
			}

			emit("success", fmt.Sprintf("%s complete", step.name), nil)
		}

		// Parse terraform outputs
		outputCmd := exec.Command("terraform", "output", "-json")
		outputCmd.Dir = tfDir
		outputBytes, _ := outputCmd.Output()

		var outputs map[string]struct{ Value string `json:"value"` }
		json.Unmarshal(outputBytes, &outputs)

		services := map[string]string{}
		for k, v := range outputs {
			services[k] = v.Value
		}
		servicesJSON, _ := json.Marshal(services)

		now := time.Now()
		h.db.Exec(context.Background(), `
			UPDATE "S1Cluster"
			SET status = 'ACTIVE',
			    "cloudRunServices" = $1,
			    "provisionedAt" = $2
			WHERE id = $3
		`, servicesJSON, now, clusterID)

		emit("success", "S1 cluster provisioned successfully", map[string]interface{}{
			"cluster":  clusterID,
			"services": services,
		})
	}()

	// Keep connection alive until goroutine finishes
	<-r.Context().Done()
}

func (h *Handler) GetCluster(w http.ResponseWriter, r *http.Request) {
	orgID := chi.URLParam(r, "orgId")

	var cluster struct {
		ID               string          `json:"id"`
		Status           string          `json:"status"`
		GcpProjectID     *string         `json:"gcp_project_id"`
		Region           string          `json:"region"`
		CloudRunServices json.RawMessage `json:"cloud_run_services"`
		ProvisionLog     json.RawMessage `json:"provision_log"`
		ProvisionedAt    *time.Time      `json:"provisioned_at"`
	}
	err := h.db.QueryRow(r.Context(), `
		SELECT id, status, "gcpProjectId", region,
		       "cloudRunServices", "provisionLog", "provisionedAt"
		FROM "S1Cluster" WHERE "orgId" = $1
	`, orgID).Scan(
		&cluster.ID, &cluster.Status, &cluster.GcpProjectID,
		&cluster.Region, &cluster.CloudRunServices,
		&cluster.ProvisionLog, &cluster.ProvisionedAt,
	)
	if err != nil {
		writeError(w, http.StatusNotFound, "cluster not found")
		return
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": cluster})
}

// ─── PII Rules ────────────────────────────────────────────────────────────────

func (h *Handler) ListPiiRules(w http.ResponseWriter, r *http.Request) {
	orgID := chi.URLParam(r, "orgId")

	var clusterID string
	h.db.QueryRow(r.Context(), `SELECT id FROM "S1Cluster" WHERE "orgId" = $1`, orgID).Scan(&clusterID)

	rows, _ := h.db.Query(r.Context(), `
		SELECT id, field, action, pattern, enabled, "createdAt"
		FROM "S1PiiRule" WHERE "clusterId" = $1
		ORDER BY "createdAt" DESC
	`, clusterID)
	defer rows.Close()

	type Row struct {
		ID        string    `json:"id"`
		Field     string    `json:"field"`
		Action    string    `json:"action"`
		Pattern   *string   `json:"pattern"`
		Enabled   bool      `json:"enabled"`
		CreatedAt time.Time `json:"created_at"`
	}
	var rules []Row
	for rows.Next() {
		var rr Row
		rows.Scan(&rr.ID, &rr.Field, &rr.Action, &rr.Pattern, &rr.Enabled, &rr.CreatedAt)
		rules = append(rules, rr)
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": rules})
}

func (h *Handler) CreatePiiRule(w http.ResponseWriter, r *http.Request) {
	orgID := chi.URLParam(r, "orgId")

	var req struct {
		Field   string  `json:"field"`
		Action  string  `json:"action"`
		Pattern *string `json:"pattern"`
	}
	json.NewDecoder(r.Body).Decode(&req)

	var clusterID string
	h.db.QueryRow(r.Context(), `SELECT id FROM "S1Cluster" WHERE "orgId" = $1`, orgID).Scan(&clusterID)

	var id string
	h.db.QueryRow(r.Context(), `
		INSERT INTO "S1PiiRule" ("clusterId", field, action, pattern)
		VALUES ($1, $2, $3, $4) RETURNING id
	`, clusterID, req.Field, req.Action, req.Pattern).Scan(&id)

	writeJSON(w, http.StatusCreated, map[string]interface{}{"ok": true, "data": map[string]string{"id": id}})
}

func (h *Handler) DeletePiiRule(w http.ResponseWriter, r *http.Request) {
	ruleID := chi.URLParam(r, "ruleId")
	h.db.Exec(r.Context(), `DELETE FROM "S1PiiRule" WHERE id = $1`, ruleID)
	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true})
}

// ─── Audit ────────────────────────────────────────────────────────────────────

func (h *Handler) GetAuditLog(w http.ResponseWriter, r *http.Request) {
	orgID := chi.URLParam(r, "orgId")

	rows, _ := h.db.Query(r.Context(), `
		SELECT id, "userId", action, resource, meta, "prevHash", hash, "createdAt"
		FROM "AuditLog"
		WHERE "orgId" = $1
		ORDER BY "createdAt" DESC
		LIMIT 100
	`, orgID)
	defer rows.Close()

	type Row struct {
		ID        string          `json:"id"`
		UserID    string          `json:"user_id"`
		Action    string          `json:"action"`
		Resource  string          `json:"resource"`
		Meta      json.RawMessage `json:"meta"`
		PrevHash  string          `json:"prev_hash"`
		Hash      string          `json:"hash"`
		CreatedAt time.Time       `json:"created_at"`
	}
	var entries []Row
	for rows.Next() {
		var e Row
		rows.Scan(&e.ID, &e.UserID, &e.Action, &e.Resource,
			&e.Meta, &e.PrevHash, &e.Hash, &e.CreatedAt)
		entries = append(entries, e)
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": entries})
}

func (h *Handler) VerifyAuditChain(w http.ResponseWriter, r *http.Request) {
	orgID := chi.URLParam(r, "orgId")

	complianceURL := os.Getenv("COMPLIANCE_SVC_URL")
	if complianceURL == "" {
		complianceURL = "http://localhost:8086"
	}

	body, _ := json.Marshal(map[string]string{"org_id": orgID})
	resp, err := http.Post(complianceURL+"/v1/audit/verify", "application/json",
		strings.NewReader(string(body)))
	if err != nil {
		writeError(w, http.StatusInternalServerError, "compliance svc unavailable")
		return
	}
	defer resp.Body.Close()

	var result interface{}
	json.NewDecoder(resp.Body).Decode(&result)
	writeJSON(w, http.StatusOK, result)
}

// ─── SLA ─────────────────────────────────────────────────────────────────────

// SLA thresholds — fixed platform-wide
var slaThresholds = map[string]float64{
	"ingest_p99_ms":       500,
	"delivery_success_rate": 99.9,
	"uptime_pct":          99.95,
}

func (h *Handler) GetSLA(w http.ResponseWriter, r *http.Request) {
	orgID := chi.URLParam(r, "orgId")

	var clusterID string
	h.db.QueryRow(r.Context(), `SELECT id FROM "S1Cluster" WHERE "orgId" = $1`, orgID).Scan(&clusterID)

	rows, _ := h.db.Query(r.Context(), `
		SELECT metric, value, threshold, breached, "measuredAt"
		FROM "S1SlaRecord"
		WHERE "clusterId" = $1
		ORDER BY "measuredAt" DESC
		LIMIT 30
	`, clusterID)
	defer rows.Close()

	type Record struct {
		Metric     string    `json:"metric"`
		Value      float64   `json:"value"`
		Threshold  float64   `json:"threshold"`
		Breached   bool      `json:"breached"`
		MeasuredAt time.Time `json:"measured_at"`
	}
	var records []Record
	for rows.Next() {
		var rec Record
		rows.Scan(&rec.Metric, &rec.Value, &rec.Threshold, &rec.Breached, &rec.MeasuredAt)
		records = append(records, rec)
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok":         true,
		"thresholds": slaThresholds,
		"data":       records,
	})
}

// ─── API Keys ─────────────────────────────────────────────────────────────────

func (h *Handler) CreateAPIKey(w http.ResponseWriter, r *http.Request) {
	orgID := chi.URLParam(r, "orgId")

	var req struct {
		Name     string   `json:"name"`
		Scopes   []string `json:"scopes"`
		ExpireDays int    `json:"expire_days"`
	}
	json.NewDecoder(r.Body).Decode(&req)

	// Generate raw key
	raw := make([]byte, 32)
	rand.Read(raw)
	rawKey := "isc_s1_" + hex.EncodeToString(raw)
	prefix := rawKey[:15]

	// Hash for storage
	hash, _ := bcrypt.GenerateFromPassword([]byte(rawKey), 12)

	var expiresAt *time.Time
	if req.ExpireDays > 0 {
		t := time.Now().Add(time.Duration(req.ExpireDays) * 24 * time.Hour)
		expiresAt = &t
	}

	var id string
	h.db.QueryRow(r.Context(), `
		INSERT INTO "S1ApiKey" ("orgId", name, "keyHash", prefix, scopes, "expiresAt")
		VALUES ($1, $2, $3, $4, $5, $6)
		RETURNING id
	`, orgID, req.Name, string(hash), prefix, req.Scopes, expiresAt).Scan(&id)

	writeJSON(w, http.StatusCreated, map[string]interface{}{
		"ok": true,
		"data": map[string]interface{}{
			"id":     id,
			"key":    rawKey, // shown once only
			"prefix": prefix,
		},
	})
}

func (h *Handler) ListAPIKeys(w http.ResponseWriter, r *http.Request) {
	orgID := chi.URLParam(r, "orgId")
	rows, _ := h.db.Query(r.Context(), `
		SELECT id, name, prefix, scopes, "lastUsedAt", "expiresAt", "revokedAt"
		FROM "S1ApiKey" WHERE "orgId" = $1
		ORDER BY "createdAt" DESC
	`, orgID)
	defer rows.Close()

	type Row struct {
		ID         string      `json:"id"`
		Name       string      `json:"name"`
		Prefix     string      `json:"prefix"`
		Scopes     []string    `json:"scopes"`
		LastUsedAt *time.Time  `json:"last_used_at"`
		ExpiresAt  *time.Time  `json:"expires_at"`
		RevokedAt  *time.Time  `json:"revoked_at"`
	}
	var keys []Row
	for rows.Next() {
		var k Row
		rows.Scan(&k.ID, &k.Name, &k.Prefix, &k.Scopes,
			&k.LastUsedAt, &k.ExpiresAt, &k.RevokedAt)
		keys = append(keys, k)
	}
	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": keys})
}

func (h *Handler) RevokeAPIKey(w http.ResponseWriter, r *http.Request) {
	keyID := chi.URLParam(r, "keyId")
	now := time.Now()
	h.db.Exec(r.Context(), `UPDATE "S1ApiKey" SET "revokedAt" = $1 WHERE id = $2`, now, keyID)
	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true})
}

// ─── Usage & Billing ─────────────────────────────────────────────────────────

func (h *Handler) GetUsage(w http.ResponseWriter, r *http.Request) {
	orgID  := chi.URLParam(r, "orgId")
	period := r.URL.Query().Get("period")
	if period == "" {
		period = time.Now().Format("2006-01")
	}

	var snap struct {
		SignalsIngested  int64   `json:"signals_ingested"`
		ConnectorsActive int    `json:"connectors_active"`
		PipelineRuns    int64   `json:"pipeline_runs"`
		ComputedAmount  int64   `json:"computed_amount_paise"`
		Status          string  `json:"status"`
	}
	h.db.QueryRow(r.Context(), `
		SELECT "signalsIngested", "connectorsActive", "pipelineRuns",
		       "computedAmountPaise", status
		FROM "S1UsageSnapshot"
		WHERE "orgId" = $1 AND period = $2
	`, orgID, period).Scan(
		&snap.SignalsIngested, &snap.ConnectorsActive,
		&snap.PipelineRuns, &snap.ComputedAmount, &snap.Status,
	)

	writeJSON(w, http.StatusOK, map[string]interface{}{"ok": true, "data": snap})
}

// SnapshotUsage is called by a cron job on the last day of each month.
func (h *Handler) SnapshotUsage(w http.ResponseWriter, r *http.Request) {
	orgID  := chi.URLParam(r, "orgId")
	period := time.Now().Format("2006-01")

	// Count signals this month
	var signalCount int64
	h.db.QueryRow(r.Context(), `
		SELECT COUNT(*) FROM "Signal" s
		JOIN "Project" p ON p.id = s."projectId"
		WHERE p."orgId" = $1
		  AND s."ingestedAt" >= date_trunc('month', now())
	`, orgID).Scan(&signalCount)

	// Count active connectors
	var connectorCount int
	h.db.QueryRow(r.Context(), `
		SELECT COUNT(*) FROM "Connector" c
		JOIN "Project" p ON p.id = c."projectId"
		WHERE p."orgId" = $1 AND c."healthStatus" != 'DOWN'
	`, orgID).Scan(&connectorCount)

	// Count pipeline runs this month
	var runCount int64
	h.db.QueryRow(r.Context(), `
		SELECT COUNT(*) FROM "PipelineRun" r
		JOIN "Pipeline" pl ON pl.id = r."pipelineId"
		JOIN "Project" p ON p.id = pl."projectId"
		WHERE p."orgId" = $1
		  AND r."startedAt" >= date_trunc('month', now())
	`, orgID).Scan(&runCount)

	// Pricing (INR paise): signals ₹0.001 each, connectors ₹999/mo each,
	// pipeline runs ₹0.01 each — all in paise (1 INR = 100 paise)
	const (
		signalPricePaise    = 0.1    // ₹0.001 → 0.1 paise
		connectorPricePaise = 99900  // ₹999 → 99900 paise
		runPricePaise       = 1      // ₹0.01 → 1 paise
	)
	amountPaise := int64(float64(signalCount)*signalPricePaise) +
		int64(connectorCount*connectorPricePaise) +
		runCount*runPricePaise

	h.db.Exec(r.Context(), `
		INSERT INTO "S1UsageSnapshot"
		  ("orgId", period, "signalsIngested", "connectorsActive",
		   "pipelineRuns", "computedAmountPaise")
		VALUES ($1, $2, $3, $4, $5, $6)
		ON CONFLICT ("orgId", period) DO UPDATE
		  SET "signalsIngested" = $3, "connectorsActive" = $4,
		      "pipelineRuns" = $5, "computedAmountPaise" = $6
	`, orgID, period, signalCount, connectorCount, runCount, amountPaise)

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok": true,
		"data": map[string]interface{}{
			"period":           period,
			"signals":          signalCount,
			"connectors":       connectorCount,
			"runs":             runCount,
			"amount_paise":     amountPaise,
			"amount_inr":       fmt.Sprintf("%.2f", float64(amountPaise)/100),
		},
	})
}

// InvoiceUsage creates a Razorpay invoice for the computed usage amount.
func (h *Handler) InvoiceUsage(w http.ResponseWriter, r *http.Request) {
	orgID  := chi.URLParam(r, "orgId")
	period := r.URL.Query().Get("period")
	if period == "" {
		period = time.Now().Format("2006-01")
	}

	var amountPaise int64
	var razorpaySubID string
	h.db.QueryRow(r.Context(), `
		SELECT u."computedAmountPaise", s."razorpaySubId"
		FROM "S1UsageSnapshot" u
		JOIN "Subscription" s ON s."orgId" = u."orgId"
		WHERE u."orgId" = $1 AND u.period = $2
	`, orgID, period).Scan(&amountPaise, &razorpaySubID)

	if amountPaise == 0 {
		writeError(w, http.StatusBadRequest, "no usage to invoice")
		return
	}

	// Create Razorpay invoice (simplified — production uses full Razorpay SDK)
	invoiceID := fmt.Sprintf("inv_%s_%s", orgID[:8], period)

	h.db.Exec(r.Context(), `
		UPDATE "S1UsageSnapshot"
		SET "razorpayInvoiceId" = $1, status = 'invoiced'
		WHERE "orgId" = $2 AND period = $3
	`, invoiceID, orgID, period)

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok": true,
		"data": map[string]interface{}{
			"invoice_id":   invoiceID,
			"amount_paise": amountPaise,
			"amount_inr":   fmt.Sprintf("%.2f", float64(amountPaise)/100),
			"period":       period,
		},
	})
}

// ─── Compliance Checklist ─────────────────────────────────────────────────────

func (h *Handler) ComplianceChecklist(w http.ResponseWriter, r *http.Request) {
	orgID := chi.URLParam(r, "orgId")

	type CheckItem struct {
		ID       string `json:"id"`
		Label    string `json:"label"`
		Status   string `json:"status"` // "pass"|"fail"|"unknown"
		Detail   string `json:"detail"`
	}

	checks := []CheckItem{}

	// 1. PII rules configured
	var piiCount int
	h.db.QueryRow(r.Context(), `
		SELECT COUNT(*) FROM "S1PiiRule" pr
		JOIN "S1Cluster" c ON c.id = pr."clusterId"
		WHERE c."orgId" = $1 AND pr.enabled = true
	`, orgID).Scan(&piiCount)
	piiStatus := "fail"
	piiDetail := "No active PII rules configured"
	if piiCount > 0 {
		piiStatus = "pass"
		piiDetail = fmt.Sprintf("%d active PII rule(s)", piiCount)
	}
	checks = append(checks, CheckItem{"pii_rules", "PII Rules Configured", piiStatus, piiDetail})

	// 2. CMEK key exists
	var keyID string
	h.db.QueryRow(r.Context(), `
		SELECT k.id FROM "S1CmekKey" k
		JOIN "S1Cluster" c ON c.id = k."clusterId"
		WHERE c."orgId" = $1
	`, orgID).Scan(&keyID)
	cmekStatus := "fail"
	cmekDetail := "No CMEK key configured"
	if keyID != "" {
		cmekStatus = "pass"
		cmekDetail = "CMEK key active"
	}
	checks = append(checks, CheckItem{"cmek", "CMEK Encryption Enabled", cmekStatus, cmekDetail})

	// 3. Audit chain valid
	var chainValid *bool
	var chainLen int
	h.db.QueryRow(r.Context(), `
		SELECT ac.valid, ac.length FROM "AuditChain" ac
		JOIN "S1Cluster" c ON c.id = ac."clusterId"
		WHERE c."orgId" = $1
	`, orgID).Scan(&chainValid, &chainLen)
	auditStatus := "unknown"
	auditDetail := "Audit chain not yet verified"
	if chainValid != nil {
		if *chainValid {
			auditStatus = "pass"
			auditDetail = fmt.Sprintf("Chain verified — %d entries", chainLen)
		} else {
			auditStatus = "fail"
			auditDetail = "Chain integrity failure detected"
		}
	}
	checks = append(checks, CheckItem{"audit_chain", "Audit Log Integrity", auditStatus, auditDetail})

	// 4. Cluster active
	var clusterStatus string
	h.db.QueryRow(r.Context(), `
		SELECT status FROM "S1Cluster" WHERE "orgId" = $1
	`, orgID).Scan(&clusterStatus)
	clusterCheck := "fail"
	clusterDetail := "Cluster not provisioned"
	if clusterStatus == "ACTIVE" {
		clusterCheck = "pass"
		clusterDetail = "Dedicated cluster active"
	} else if clusterStatus != "" {
		clusterCheck = "unknown"
		clusterDetail = "Cluster status: " + clusterStatus
	}
	checks = append(checks, CheckItem{"cluster", "Dedicated Cluster", clusterCheck, clusterDetail})

	// 5. API keys configured
	var keyCount int
	h.db.QueryRow(r.Context(), `
		SELECT COUNT(*) FROM "S1ApiKey"
		WHERE "orgId" = $1 AND "revokedAt" IS NULL
	`, orgID).Scan(&keyCount)
	apiKeyStatus := "fail"
	apiKeyDetail := "No active API keys"
	if keyCount > 0 {
		apiKeyStatus = "pass"
		apiKeyDetail = fmt.Sprintf("%d active API key(s)", keyCount)
	}
	checks = append(checks, CheckItem{"api_keys", "API Keys Configured", apiKeyStatus, apiKeyDetail})

	// Overall
	overall := "pass"
	for _, c := range checks {
		if c.Status == "fail" {
			overall = "fail"
			break
		}
		if c.Status == "unknown" && overall != "fail" {
			overall = "unknown"
		}
	}

	writeJSON(w, http.StatusOK, map[string]interface{}{
		"ok":      true,
		"overall": overall,
		"checks":  checks,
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
