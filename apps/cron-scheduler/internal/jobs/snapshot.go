package jobs

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

type SnapshotJob struct {
	db *pgxpool.Pool
}

func NewSnapshotJob(db *pgxpool.Pool) *SnapshotJob {
	return &SnapshotJob{db: db}
}

// Run creates a pipeline snapshot — reads signals from Postgres, stores metadata.
// In production, this would upload to GCP Cloud Storage.
// For Phase 4: stores snapshot record with signal count.
func (j *SnapshotJob) Run(ctx context.Context, pipelineID, projectID, orgID string, meta map[string]string) error {
	rangeStr := "24h"
	if meta != nil {
		if r, ok := meta["range"]; ok {
			rangeStr = r
		}
	}

	var since time.Time
	switch rangeStr {
	case "7d":
		since = time.Now().Add(-7 * 24 * time.Hour)
	default:
		since = time.Now().Add(-24 * time.Hour)
	}

	// Count signals in range
	var count int
	err := j.db.QueryRow(ctx, `
		SELECT COUNT(*) FROM "Signal"
		WHERE "projectId" = $1 AND "ingestedAt" >= $2
	`, projectID, since).Scan(&count)
	if err != nil {
		return fmt.Errorf("count signals: %w", err)
	}

	// In production: serialize signals to JSON, upload to GCP Storage
	// For now: store a placeholder URL
	storageURL := fmt.Sprintf(
		"gs://isc-labs/%s/snapshots/%s/%d.json",
		orgID, pipelineID, time.Now().UnixMilli(),
	)

	_, err = j.db.Exec(ctx, `
		INSERT INTO "PipelineSnapshot"
		  ("pipelineId", "projectId", "orgId", range, "storageUrl", "signalCount")
		VALUES ($1, $2, $3, $4, $5, $6)
	`, pipelineID, projectID, orgID, rangeStr, storageURL, count)
	if err != nil {
		return fmt.Errorf("insert snapshot: %w", err)
	}

	log.Info().
		Str("pipeline", pipelineID).
		Int("signals", count).
		Str("range", rangeStr).
		Msg("snapshot created")

	return nil
}

// GetSignalsForPlayback returns signals for a pipeline in time order for replay.
func GetSignalsForPlayback(
	ctx context.Context,
	db *pgxpool.Pool,
	projectID string,
	since time.Time,
	limit int,
) ([]map[string]interface{}, error) {
	rows, err := db.Query(ctx, `
		SELECT id, source, type, payload, "traceId", "parentId",
		       tags, "emittedAt", "ingestedAt"
		FROM "Signal"
		WHERE "projectId" = $1 AND "ingestedAt" >= $2
		ORDER BY "ingestedAt" ASC
		LIMIT $3
	`, projectID, since, limit)
	if err != nil {
		return nil, err
	}
	defer rows.Close()

	var signals []map[string]interface{}
	for rows.Next() {
		var (
			id, source, sigType, traceID string
			parentID                      *string
			payload                       interface{}
			tags                          []string
			emittedAt, ingestedAt         time.Time
		)
		if err := rows.Scan(&id, &source, &sigType, &payload, &traceID,
			&parentID, &tags, &emittedAt, &ingestedAt); err != nil {
			continue
		}
		sig := map[string]interface{}{
			"id":          id,
			"source":      source,
			"type":        sigType,
			"payload":     payload,
			"trace_id":    traceID,
			"parent_id":   parentID,
			"tags":        tags,
			"emitted_at":  emittedAt,
			"ingested_at": ingestedAt,
		}
		signals = append(signals, sig)
	}
	return signals, nil
}

func GetCausalTrace(
	ctx context.Context,
	db *pgxpool.Pool,
	projectID, signalID string,
	maxDepth int,
) ([]map[string]interface{}, error) {
	var results []map[string]interface{}
	visited := map[string]bool{}

	var walk func(id string, depth int)
	walk = func(id string, depth int) {
		if depth > maxDepth || visited[id] {
			return
		}
		visited[id] = true

		var (
			src, typ, traceID string
			parentID           *string
			payload            interface{}
			tags               []string
			emittedAt          time.Time
			ingestedAt         time.Time
		)

		err := db.QueryRow(ctx, `
			SELECT source, type, payload, "traceId", "parentId",
			       tags, "emittedAt", "ingestedAt"
			FROM "Signal"
			WHERE id = $1 AND "projectId" = $2
		`, id, projectID).Scan(
			&src, &typ, &payload, &traceID, &parentID,
			&tags, &emittedAt, &ingestedAt,
		)
		if err != nil {
			return
		}

		results = append(results, map[string]interface{}{
			"id": id, "source": src, "type": typ,
			"payload": payload, "trace_id": traceID,
			"parent_id": parentID, "tags": tags,
			"emitted_at": emittedAt, "ingested_at": ingestedAt,
			"depth": depth,
		})

		if parentID != nil {
			walk(*parentID, depth+1)
		}

		// Walk children
		rows, err := db.Query(ctx, `
			SELECT id FROM "Signal"
			WHERE "parentId" = $1 AND "projectId" = $2
			ORDER BY "emittedAt" ASC
		`, id, projectID)
		if err != nil {
			return
		}
		defer rows.Close()
		for rows.Next() {
			var childID string
			rows.Scan(&childID)
			walk(childID, depth+1)
		}
	}

	walk(signalID, 0)
	return results, nil
}

func signalsToJSON(signals []map[string]interface{}) []byte {
	b, _ := json.Marshal(signals)
	return b
}
