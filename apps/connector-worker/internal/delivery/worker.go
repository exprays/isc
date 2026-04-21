package delivery

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/getsentry/sentry-go"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"github.com/rs/zerolog/log"

	"isc.dev/connector-worker/internal/circuit"
	"isc.dev/connector-worker/internal/manager"
	pb "isc.dev/proto/connector"
)

const (
	maxAttempts    = 5
	baseRetryDelay = 2 * time.Second
)

type DeliveryJob struct {
	ConnectorID string
	BinaryName  string
	Config      map[string]string
	SignalID    string
	Payload     []byte
}

type Worker struct {
	db      *pgxpool.Pool
	rdb     *redis.Client
	manager *manager.Manager
}

func New(db *pgxpool.Pool, rdb *redis.Client, mgr *manager.Manager) *Worker {
	return &Worker{db: db, rdb: rdb, manager: mgr}
}

func (w *Worker) Deliver(ctx context.Context, job DeliveryJob) {
	breaker := circuit.New(w.rdb, job.ConnectorID)

	if !breaker.Allow(ctx) {
		log.Warn().Str("connector", job.ConnectorID).Msg("delivery blocked: circuit open")
		w.recordEvent(ctx, job.ConnectorID, "circuit.blocked", map[string]any{
			"signal_id": job.SignalID,
		})
		return
	}

	client, ok := w.manager.Get(job.ConnectorID)
	if !ok {
		var err error
		_, err = w.manager.Load(job.ConnectorID, job.BinaryName)
		if err != nil {
			log.Error().Err(err).Str("connector", job.ConnectorID).Msg("plugin load failed")
			return
		}
		client, _ = w.manager.Get(job.ConnectorID)
	}

	var lastErr error
	for attempt := 1; attempt <= maxAttempts; attempt++ {
		start := time.Now()

		resp, err := client.Deliver(ctx, &pb.DeliverRequest{
			Config:   job.Config,
			SignalId: job.SignalID,
			Payload:  job.Payload,
		})

		duration := int(time.Since(start).Milliseconds())

		if err == nil && resp.Ok {
			w.recordAttempt(ctx, job.ConnectorID, job.SignalID, "SUCCESS", attempt, duration, "")
			breaker.RecordSuccess(ctx)
			w.updateConnectorHealth(ctx, job.ConnectorID, "HEALTHY")
			return
		}

		errMsg := ""
		if err != nil {
			errMsg = err.Error()
		} else {
			errMsg = resp.Message
		}

		log.Warn().
			Str("connector", job.ConnectorID).
			Str("signal", job.SignalID).
			Int("attempt", attempt).
			Str("error", errMsg).
			Msg("delivery attempt failed")

		w.recordAttempt(ctx, job.ConnectorID, job.SignalID, "FAILED", attempt, duration, errMsg)
		breaker.RecordFailure(ctx)
		lastErr = fmt.Errorf(errMsg)

		if attempt < maxAttempts {
			delay := time.Duration(attempt*attempt) * baseRetryDelay
			time.Sleep(delay)
		}
	}

	// All attempts exhausted → DLQ
	w.sendToDLQ(ctx, job, lastErr.Error(), maxAttempts)
	w.updateConnectorHealth(ctx, job.ConnectorID, "DOWN")
}

func (w *Worker) sendToDLQ(ctx context.Context, job DeliveryJob, reason string, attempts int) {
	log.Error().
		Str("connector", job.ConnectorID).
		Str("signal", job.SignalID).
		Msg("signal sent to DLQ")

	_, err := w.db.Exec(ctx, `
		INSERT INTO "DeadLetterEvent" ("connectorId", "signalId", payload, reason, attempts)
		VALUES ($1, $2, $3, $4, $5)
	`, job.ConnectorID, job.SignalID, job.Payload, reason, attempts)
	if err != nil {
		log.Error().Err(err).Msg("DLQ insert failed")
	}

	// Sentry capture
	sentry.WithScope(func(scope *sentry.Scope) {
		scope.SetTag("connector_id", job.ConnectorID)
		scope.SetTag("signal_id", job.SignalID)
		scope.SetExtra("reason", reason)
		scope.SetExtra("attempts", attempts)
		sentry.CaptureMessage("signal dead-lettered after max retries")
	})
}

func (w *Worker) recordAttempt(ctx context.Context, connectorID, signalID, status string, attempt, duration int, errMsg string) {
	var errPtr *string
	if errMsg != "" {
		errPtr = &errMsg
	}
	w.db.Exec(ctx, `
		INSERT INTO "DeliveryAttempt" ("connectorId", "signalId", status, attempt, duration, error)
		VALUES ($1, $2, $3, $4, $5, $6)
	`, connectorID, signalID, status, attempt, duration, errPtr)
}

func (w *Worker) recordEvent(ctx context.Context, connectorID, kind string, meta map[string]any) {
	data, _ := json.Marshal(meta)
	w.db.Exec(ctx, `
		INSERT INTO "ConnectorEvent" ("connectorId", kind, meta)
		VALUES ($1, $2, $3)
	`, connectorID, kind, data)
}

func (w *Worker) updateConnectorHealth(ctx context.Context, connectorID, status string) {
	w.db.Exec(ctx, `
		UPDATE "Connector" SET "healthStatus" = $1, "lastChecked" = now()
		WHERE id = $2
	`, status, connectorID)
}
