package ingest

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"math/rand"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/oklog/ulid/v2"
	"github.com/redis/go-redis/v9"
	"github.com/rs/zerolog/log"

	"isc.dev/signal-ingest/internal/config"
	"isc.dev/signal-ingest/internal/rules"
	"isc.dev/signal-ingest/internal/schema"
)

const (
	redisChanPrefix     = "signals:"
	redisDedupePrefix   = "dedup:"
	fallbackMaxPayload  = 1 << 20 // 1MB fallback
	fallbackBatchMax    = 100
)

// Handler processes incoming signal ingestion requests.
// Reads project-level config and rules from the database (cached).
type Handler struct {
	db     *pgxpool.Pool
	rdb    *redis.Client
	cfgStore *config.ConfigStore
	rulesEngine *rules.Engine
}

// NewHandler creates a handler with config store and rules engine.
func NewHandler(db *pgxpool.Pool, rdb *redis.Client, cfgStore *config.ConfigStore, rulesEngine *rules.Engine) *Handler {
	return &Handler{
		db:          db,
		rdb:         rdb,
		cfgStore:    cfgStore,
		rulesEngine: rulesEngine,
	}
}

// IngestOne handles POST /v1/signals
func (h *Handler) IngestOne(w http.ResponseWriter, r *http.Request) {
	projectID := r.Header.Get("X-ISC-Project-Key")
	if projectID == "" {
		writeError(w, http.StatusUnauthorized, "missing X-ISC-Project-Key")
		return
	}

	// Load project config (cached)
	cfg := h.cfgStore.Get(r.Context(), projectID)

	maxBytes := int64(cfg.MaxPayloadBytes)
	if maxBytes <= 0 {
		maxBytes = fallbackMaxPayload
	}

	r.Body = http.MaxBytesReader(w, r.Body, maxBytes)
	body, err := io.ReadAll(r.Body)
	if err != nil {
		if strings.Contains(err.Error(), "http: request body too large") {
			writeError(w, http.StatusRequestEntityTooLarge,
				fmt.Sprintf("payload exceeds %d byte limit", maxBytes))
			return
		}
		writeError(w, http.StatusBadRequest, "failed to read body")
		return
	}

	var sig Signal
	if err := json.Unmarshal(body, &sig); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON")
		return
	}

	if err := validateSignal(&sig); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	// Apply sampling (project-level)
	if cfg.SamplingRate < 1.0 && cfg.SamplingRate >= 0 {
		if rand.Float64() > cfg.SamplingRate {
			// Sampled out — return success but don't persist
			writeJSON(w, http.StatusAccepted, IngestResponse{OK: true, IDs: []string{sig.ID}})
			return
		}
	}

	// Apply signal rules
	ruleResult := h.rulesEngine.Evaluate(r.Context(), projectID, &rules.SignalData{
		Source:  sig.Source,
		Type:    sig.Type,
		Tags:    sig.Tags,
		Payload: toMap(sig.Payload),
	})

	if ruleResult.Action == rules.ActionDrop {
		log.Debug().
			Str("signal", sig.ID).
			Str("rule", ruleResult.MatchedRule).
			Msg("signal dropped by rule")
		writeJSON(w, http.StatusAccepted, IngestResponse{OK: true, IDs: []string{sig.ID}})
		return
	}

	// Append tags from rules
	if len(ruleResult.AddTags) > 0 {
		sig.Tags = append(sig.Tags, ruleResult.AddTags...)
	}

	// Deduplication check
	if cfg.DedupeEnabled {
		if h.isDuplicate(r.Context(), projectID, sig.ID, cfg.DedupeWindowSec) {
			log.Debug().Str("signal", sig.ID).Msg("duplicate signal dropped")
			writeJSON(w, http.StatusAccepted, IngestResponse{OK: true, IDs: []string{sig.ID}})
			return
		}
	}

	// Schema enforcement
	if cfg.SchemaEnforcement == "reject" {
		if !h.checkSchemaCompliance(r.Context(), projectID, &sig) {
			writeError(w, http.StatusBadRequest, "signal payload does not conform to inferred schema")
			return
		}
	}

	// Compute TTL if enabled
	var ttl *time.Time
	if cfg.SignalTtlEnabled && cfg.DefaultTtlHours > 0 {
		t := time.Now().UTC().Add(time.Duration(cfg.DefaultTtlHours) * time.Hour)
		ttl = &t
	}

	id, err := h.persist(r.Context(), projectID, &sig, ttl)
	if err != nil {
		log.Error().Err(err).Msg("persist failed")
		writeError(w, http.StatusInternalServerError, "internal error")
		return
	}

	go h.publishToRedis(projectID, &sig)
	go schema.Infer(h.db, projectID, sig.Source, sig.Type, sig.Payload)

	writeJSON(w, http.StatusAccepted, IngestResponse{OK: true, IDs: []string{id}})
}

// IngestBatch handles POST /v1/signals/batch
func (h *Handler) IngestBatch(w http.ResponseWriter, r *http.Request) {
	projectID := r.Header.Get("X-ISC-Project-Key")
	if projectID == "" {
		writeError(w, http.StatusUnauthorized, "missing X-ISC-Project-Key")
		return
	}

	cfg := h.cfgStore.Get(r.Context(), projectID)

	maxBytes := int64(cfg.MaxPayloadBytes) * 10
	if maxBytes <= 0 {
		maxBytes = fallbackMaxPayload * 10
	}

	r.Body = http.MaxBytesReader(w, r.Body, maxBytes)
	body, err := io.ReadAll(r.Body)
	if err != nil {
		writeError(w, http.StatusRequestEntityTooLarge, "batch payload too large")
		return
	}

	var batch BatchRequest
	if err := json.Unmarshal(body, &batch); err != nil {
		writeError(w, http.StatusBadRequest, "invalid JSON")
		return
	}

	batchMax := cfg.BatchMaxSize
	if batchMax <= 0 {
		batchMax = fallbackBatchMax
	}

	if len(batch.Signals) == 0 || len(batch.Signals) > batchMax {
		writeError(w, http.StatusBadRequest,
			fmt.Sprintf("batch must contain 1–%d signals", batchMax))
		return
	}

	// Compute TTL once for the batch
	var ttl *time.Time
	if cfg.SignalTtlEnabled && cfg.DefaultTtlHours > 0 {
		t := time.Now().UTC().Add(time.Duration(cfg.DefaultTtlHours) * time.Hour)
		ttl = &t
	}

	ids := make([]string, 0, len(batch.Signals))
	for i := range batch.Signals {
		sig := &batch.Signals[i]
		if err := validateSignal(sig); err != nil {
			writeError(w, http.StatusBadRequest, fmt.Sprintf("signal[%d]: %s", i, err.Error()))
			return
		}

		// Apply sampling
		if cfg.SamplingRate < 1.0 && cfg.SamplingRate >= 0 {
			if rand.Float64() > cfg.SamplingRate {
				ids = append(ids, sig.ID)
				continue // sampled out
			}
		}

		// Apply rules
		ruleResult := h.rulesEngine.Evaluate(r.Context(), projectID, &rules.SignalData{
			Source:  sig.Source,
			Type:    sig.Type,
			Tags:    sig.Tags,
			Payload: toMap(sig.Payload),
		})

		if ruleResult.Action == rules.ActionDrop {
			ids = append(ids, sig.ID) // still return ID to client
			continue
		}

		if len(ruleResult.AddTags) > 0 {
			sig.Tags = append(sig.Tags, ruleResult.AddTags...)
		}

		// Dedup
		if cfg.DedupeEnabled {
			if h.isDuplicate(r.Context(), projectID, sig.ID, cfg.DedupeWindowSec) {
				ids = append(ids, sig.ID)
				continue
			}
		}

		id, err := h.persist(r.Context(), projectID, sig, ttl)
		if err != nil {
			log.Error().Err(err).Int("index", i).Msg("batch persist failed")
			writeError(w, http.StatusInternalServerError, "internal error")
			return
		}
		ids = append(ids, id)
		go h.publishToRedis(projectID, sig)
		go schema.Infer(h.db, projectID, sig.Source, sig.Type, sig.Payload)
	}

	writeJSON(w, http.StatusAccepted, IngestResponse{OK: true, IDs: ids})
}

func (h *Handler) persist(ctx context.Context, projectID string, sig *Signal, ttl *time.Time) (string, error) {
	ingestedAt := time.Now().UTC()

	_, err := h.db.Exec(ctx, `
		INSERT INTO "Signal" (
			id, source, type, "schemaV", payload, "traceId", "parentId",
			tags, "emittedAt", "ingestedAt", ttl, "projectId"
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
		ON CONFLICT (id) DO NOTHING
	`,
		sig.ID, sig.Source, sig.Type,
		sig.SchemaV, sig.Payload,
		sig.TraceID, sig.ParentID,
		sig.Tags, sig.EmittedAt, ingestedAt,
		ttl, projectID,
	)
	return sig.ID, err
}

func (h *Handler) publishToRedis(projectID string, sig *Signal) {
	ctx := context.Background()
	data, _ := json.Marshal(sig)
	channel := redisChanPrefix + projectID
	if err := h.rdb.Publish(ctx, channel, data).Err(); err != nil {
		log.Error().Err(err).Str("channel", channel).Msg("redis publish failed")
	}
}

// isDuplicate checks Redis for a recent signal with the same ID.
// Sets the key with TTL if not present (returns false = not duplicate).
func (h *Handler) isDuplicate(ctx context.Context, projectID, signalID string, windowSec int) bool {
	key := redisDedupePrefix + projectID + ":" + signalID
	ttl := time.Duration(windowSec) * time.Second

	// SET NX: only sets if key doesn't exist
	ok, err := h.rdb.SetNX(ctx, key, "1", ttl).Result()
	if err != nil {
		log.Error().Err(err).Str("key", key).Msg("dedup: redis error")
		return false // fail open
	}
	return !ok // if SetNX returned false, key already existed = duplicate
}

// checkSchemaCompliance validates that a signal's payload shape matches the
// inferred schema for its source+type pair.
func (h *Handler) checkSchemaCompliance(ctx context.Context, projectID string, sig *Signal) bool {
	queryCtx, cancel := context.WithTimeout(ctx, 2*time.Second)
	defer cancel()

	var shapeJSON []byte
	var sampleCount int
	err := h.db.QueryRow(queryCtx, `
		SELECT shape, "sampleCount"
		FROM "SignalSchema"
		WHERE "projectId" = $1 AND source = $2 AND type = $3
	`, projectID, sig.Source, sig.Type).Scan(&shapeJSON, &sampleCount)

	if err != nil {
		// No schema found — allow signal through (schema not yet inferred)
		return true
	}

	// Only enforce if we have enough samples to trust the schema
	if sampleCount < 3 {
		return true
	}

	var expectedShape map[string]string
	if err := json.Unmarshal(shapeJSON, &expectedShape); err != nil {
		return true // can't parse schema — allow through
	}

	// Check that all expected fields are present in the payload
	payloadMap := toMap(sig.Payload)
	for field := range expectedShape {
		if _, exists := payloadMap[field]; !exists {
			log.Warn().
				Str("signal", sig.ID).
				Str("field", field).
				Msg("schema enforcement: missing field")
			return false
		}
	}

	return true
}

func validateSignal(sig *Signal) error {
	if sig.ID == "" {
		return fmt.Errorf("id is required")
	}
	if _, err := ulid.ParseStrict(sig.ID); err != nil {
		return fmt.Errorf("id must be a valid ULID")
	}
	if sig.Source == "" {
		return fmt.Errorf("source is required")
	}
	if sig.Type == "" {
		return fmt.Errorf("type is required")
	}
	if sig.TraceID == "" {
		return fmt.Errorf("trace_id is required")
	}
	if sig.SchemaV == "" {
		sig.SchemaV = "1.0.0"
	}
	if sig.Tags == nil {
		sig.Tags = []string{}
	}
	return nil
}

// toMap extracts a map from the payload interface.
func toMap(payload interface{}) map[string]interface{} {
	if m, ok := payload.(map[string]interface{}); ok {
		return m
	}
	raw, err := json.Marshal(payload)
	if err != nil {
		return nil
	}
	var m map[string]interface{}
	json.Unmarshal(raw, &m)
	return m
}

func writeJSON(w http.ResponseWriter, status int, v interface{}) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(v)
}

func writeError(w http.ResponseWriter, status int, msg string) {
	w.Header().Set("Content-Type", "application/json")
	w.WriteHeader(status)
	json.NewEncoder(w).Encode(map[string]interface{}{
		"ok":    false,
		"error": msg,
	})
}
