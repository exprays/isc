package middleware

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"go.opentelemetry.io/otel/trace"
)

func genID() string { return fmt.Sprintf("ts_%d", time.Now().UnixNano()) }

// PersistTrace saves span metadata to Postgres for in-dashboard trace viewer.
// Applied selectively to signal and pipeline routes.
func PersistTrace(db *pgxpool.Pool) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			start := time.Now()
			next.ServeHTTP(w, r)
			duration := int(time.Since(start).Milliseconds())

			span := trace.SpanFromContext(r.Context())
			sc   := span.SpanContext()
			if !sc.IsValid() {
				return
			}

			orgID     := r.Context().Value("org_id")
			projectID := r.Context().Value("project_id")

			attrs, _ := json.Marshal(map[string]interface{}{
				"http.method": r.Method,
				"http.path":   r.URL.Path,
				"http.status": w.Header().Get("X-Status"),
			})

			go db.Exec(context.Background(), `
				INSERT INTO "TraceSpan"
				  (id, "traceId", "spanId", service, operation,
				   "startTime", "endTime", "durationMs", attributes,
				   "orgId", "projectId")
				VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
				ON CONFLICT ("spanId") DO NOTHING
			`,
				genID(),
				sc.TraceID().String(),
				sc.SpanID().String(),
				"api-gateway",
				r.Method+" "+r.URL.Path,
				start,
				time.Now(),
				duration,
				attrs,
				orgID,
				projectID,
			)
		})
	}
}
