package ingest

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/oklog/ulid/v2"
	"github.com/redis/go-redis/v9"
	"github.com/rs/zerolog/log"

	"isc.dev/signal-ingest/internal/schema"
)

const (
	maxPayloadBytes = 1 << 20 // 1MB
	redisChanPrefix = "signals:"
)

type Handler struct {
	db  *pgxpool.Pool
	rdb *redis.Client
}

func NewHandler(db *pgxpool.Pool, rdb *redis.Client) *Handler {
	return &Handler{db: db, rdb: rdb}
}

// IngestOne handles POST /v1/signals
func (h *Handler) IngestOne(w http.ResponseWriter, r *http.Request) {
	projectID := r.Header.Get("X-ISC-Project-Key")
	if projectID == "" {
		writeError(w, http.StatusUnauthorized, "missing X-ISC-Project-Key")
		return
	}

	r.Body = http.MaxBytesReader(w, r.Body, maxPayloadBytes)
	body, err := io.ReadAll(r.Body)
	if err != nil {
		if strings.Contains(err.Error(), "http: request body too large") {
			writeError(w, http.StatusRequestEntityTooLarge, "payload exceeds 1MB limit")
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

	id, err := h.persist(r.Context(), projectID, &sig)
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

	r.Body = http.MaxBytesReader(w, r.Body, maxPayloadBytes*10)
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

	if len(batch.Signals) == 0 || len(batch.Signals) > 100 {
		writeError(w, http.StatusBadRequest, "batch must contain 1–100 signals")
		return
	}

	ids := make([]string, 0, len(batch.Signals))
	for i := range batch.Signals {
		sig := &batch.Signals[i]
		if err := validateSignal(sig); err != nil {
			writeError(w, http.StatusBadRequest, fmt.Sprintf("signal[%d]: %s", i, err.Error()))
			return
		}
		id, err := h.persist(r.Context(), projectID, sig)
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

func (h *Handler) persist(ctx context.Context, projectID string, sig *Signal) (string, error) {
	ingestedAt := time.Now().UTC()
	
	_, err := h.db.Exec(ctx, `
		INSERT INTO "Signal" (
			id, source, type, "schemaV", payload, "traceId", "parentId",
			tags, "emittedAt", "ingestedAt", "projectId"
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
		ON CONFLICT (id) DO NOTHING
	`,
		sig.ID, sig.Source, sig.Type,
		sig.SchemaV, sig.Payload,
		sig.TraceID, sig.ParentID,
		sig.Tags, sig.EmittedAt, ingestedAt,
		projectID,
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
