package schema

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

const inferThreshold = 3

// Infer updates the SignalSchema table for a given source+type pair.
// Called in a goroutine — logs errors, does not return them.
func Infer(db *pgxpool.Pool, projectID, source, sigType string, payload interface{}) {
	ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
	defer cancel()

	shape := extractShape(payload)
	shapeJSON, err := json.Marshal(shape)
	if err != nil {
		log.Error().Err(err).Msg("schema infer: marshal shape")
		return
	}

	_, err = db.Exec(ctx, `
		INSERT INTO "SignalSchema" ("projectId", source, type, shape, "sampleCount", "lastSeenAt", "createdAt")
		VALUES ($1, $2, $3, $4, 1, now(), now())
		ON CONFLICT ("projectId", source, type) DO UPDATE
		  SET "sampleCount" = "SignalSchema"."sampleCount" + 1,
		      "lastSeenAt"  = now(),
		      shape         = CASE
		        WHEN "SignalSchema"."sampleCount" + 1 >= $5
		        THEN $4::jsonb
		        ELSE "SignalSchema".shape
		      END,
		      version = CASE
		        WHEN "SignalSchema"."sampleCount" + 1 >= $5
		          AND "SignalSchema".shape IS DISTINCT FROM $4::jsonb
		        THEN "SignalSchema".version + 1
		        ELSE "SignalSchema".version
		      END
	`, projectID, source, sigType, shapeJSON, inferThreshold)

	if err != nil {
		log.Error().Err(err).
			Str("project", projectID).
			Str("source", source).
			Str("type", sigType).
			Msg("schema infer: upsert failed")
	}
}

// extractShape converts a payload into a shape descriptor:
// maps each key to its JSON type (string, number, boolean, object, array, null).
func extractShape(payload interface{}) map[string]string {
	shape := map[string]string{}

	data, ok := payload.(map[string]interface{})
	if !ok {
		raw, err := json.Marshal(payload)
		if err != nil {
			return shape
		}
		json.Unmarshal(raw, &data)
	}

	for k, v := range data {
		shape[k] = jsonTypeName(v)
	}
	return shape
}

func jsonTypeName(v interface{}) string {
	if v == nil {
		return "null"
	}
	switch v.(type) {
	case bool:
		return "boolean"
	case float64:
		return "number"
	case string:
		return "string"
	case []interface{}:
		return "array"
	case map[string]interface{}:
		return "object"
	default:
		return fmt.Sprintf("%T", v)
	}
}
