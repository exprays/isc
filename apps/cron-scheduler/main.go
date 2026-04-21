package main

import (
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"

	"isc.dev/cron-scheduler/internal/jobs"
	"isc.dev/cron-scheduler/internal/scheduler"
	"isc.dev/sdk-go/ratelimit"
	"isc.dev/sdk-go/tracing"

	"github.com/redis/go-redis/v9"
)

func main() {
	_ = godotenv.Load("../../.env.local")
	zerolog.TimeFieldFormat = zerolog.TimeFormatUnix
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr})

	pool, err := pgxpool.New(context.Background(), os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatal().Err(err).Msg("postgres failed")
	}

	rdb := redis.NewClient(&redis.Options{
		Addr: os.Getenv("REDIS_URL"),
	})

	shutdown, err := tracing.Init(context.Background(), "cron-scheduler")
	if err != nil {
		log.Warn().Err(err).Msg("tracing init failed")
	}
	defer shutdown()

	limiter := ratelimit.New(rdb, pool)

	sched := scheduler.New(pool)
	snapJob := jobs.NewSnapshotJob(pool)

	sched.RegisterRunner("snapshot", snapJob.Run)

	// Add monthly usage snapshot job
	// This auto-registers a cron that fires at 23:00 on the last day of each month
	// Pattern: "0 23 28-31 * *" — runs on 28-31st, handler checks if it's last day
	pool.Exec(context.Background(), `
		INSERT INTO "CronJob" (name, pattern, "targetType", "targetId", "projectId", "orgId")
		SELECT
			'monthly-usage-snapshot-' || o.id,
			'0 23 28-31 * *',
			'usage_snapshot',
			o.id,
			p.id,
			o.id
		FROM "Organization" o
		JOIN "Project" p ON p."orgId" = o.id
		WHERE o.plan = 'S1'
		ON CONFLICT DO NOTHING
	`)

	// Register usage_snapshot runner
	sched.RegisterRunner("usage_snapshot", func(ctx context.Context, targetID, projectID, orgID string, _ map[string]string) error {
		// Only run on the actual last day of month
		now := time.Now()
		tomorrow := now.AddDate(0, 0, 1)
		if now.Month() == tomorrow.Month() {
			return nil // not last day
		}

		resp, err := http.Post(
			fmt.Sprintf("%s/v1/orgs/%s/s1/usage/snapshot", os.Getenv("API_URL"), targetID),
			"application/json", nil,
		)
		if err != nil {
			return err
		}
		defer resp.Body.Close()
		return nil
	})
	if err := sched.Start(context.Background()); err != nil {
		log.Fatal().Err(err).Msg("scheduler start failed")
	}
	defer sched.Stop()

	r := chi.NewRouter()
	r.Use(middleware.RequestID, middleware.Recoverer, middleware.Logger)
	r.Use(tracing.Middleware("cron-scheduler"))
	r.Use(limiter.Middleware(func(r *http.Request) string {
		return "ip:" + r.RemoteAddr
	}))

	// CRUD for CronJobs
	r.Post("/v1/cron-jobs", func(w http.ResponseWriter, r *http.Request) {
		type Req struct {
			Name       string `json:"name"`
			Pattern    string `json:"pattern"`
			TargetType string `json:"target_type"`
			TargetID   string `json:"target_id"`
			ProjectID  string `json:"project_id"`
			OrgID      string `json:"org_id"`
			Range      string `json:"range"`
		}
		var req Req
		json.NewDecoder(r.Body).Decode(&req)

		// Validate pattern
		if _, err := scheduler.NextRuns(req.Pattern, 1); err != nil {
			writeError(w, 400, "invalid cron pattern: "+err.Error())
			return
		}

		var id string
		err := pool.QueryRow(r.Context(), `
			INSERT INTO "CronJob" (name, pattern, "targetType", "targetId", "projectId", "orgId")
			VALUES ($1, $2, $3, $4, $5, $6)
			RETURNING id
		`, req.Name, req.Pattern, req.TargetType, req.TargetID,
			req.ProjectID, req.OrgID).Scan(&id)
		if err != nil {
			writeError(w, 500, "insert failed")
			return
		}

		sched.Sync(r.Context())
		writeJSON(w, 201, map[string]interface{}{"ok": true, "data": map[string]string{"id": id}})
	})

	r.Get("/v1/cron-jobs", func(w http.ResponseWriter, r *http.Request) {
		projectID := r.URL.Query().Get("project_id")
		rows, err := pool.Query(r.Context(), `
			SELECT id, name, pattern, "targetType", "targetId", enabled,
			       "lastRunAt", "nextRunAt", "lastStatus"
			FROM "CronJob" WHERE "projectId" = $1
			ORDER BY "createdAt" DESC
		`, projectID)
		if err != nil {
			writeError(w, 500, "query failed")
			return
		}
		defer rows.Close()

		type Row struct {
			ID         string      `json:"id"`
			Name       string      `json:"name"`
			Pattern    string      `json:"pattern"`
			TargetType string      `json:"target_type"`
			TargetID   string      `json:"target_id"`
			Enabled    bool        `json:"enabled"`
			LastRunAt  interface{} `json:"last_run_at"`
			NextRunAt  interface{} `json:"next_run_at"`
			LastStatus *string     `json:"last_status"`
		}
		var cronJobs []Row
		for rows.Next() {
			var rr Row
			rows.Scan(&rr.ID, &rr.Name, &rr.Pattern, &rr.TargetType,
				&rr.TargetID, &rr.Enabled, &rr.LastRunAt,
				&rr.NextRunAt, &rr.LastStatus)
			cronJobs = append(cronJobs, rr)
		}
		writeJSON(w, 200, map[string]interface{}{"ok": true, "data": cronJobs})
	})

	r.Put("/v1/cron-jobs/{id}/toggle", func(w http.ResponseWriter, r *http.Request) {
		id := chi.URLParam(r, "id")
		pool.Exec(r.Context(), `
			UPDATE "CronJob" SET enabled = NOT enabled WHERE id = $1
		`, id)
		sched.Sync(r.Context())
		writeJSON(w, 200, map[string]interface{}{"ok": true})
	})

	r.Delete("/v1/cron-jobs/{id}", func(w http.ResponseWriter, r *http.Request) {
		id := chi.URLParam(r, "id")
		pool.Exec(r.Context(), `DELETE FROM "CronJob" WHERE id = $1`, id)
		sched.Sync(r.Context())
		writeJSON(w, 200, map[string]interface{}{"ok": true})
	})

	r.Post("/v1/cron-jobs/validate", func(w http.ResponseWriter, r *http.Request) {
		var body struct{ Pattern string `json:"pattern"` }
		json.NewDecoder(r.Body).Decode(&body)
		times, err := scheduler.NextRuns(body.Pattern, 5)
		if err != nil {
			writeJSON(w, 200, map[string]interface{}{"ok": false, "valid": false, "error": err.Error()})
			return
		}
		writeJSON(w, 200, map[string]interface{}{"ok": true, "valid": true, "next_runs": times})
	})

	r.Post("/v1/cron-jobs/{id}/run-now", func(w http.ResponseWriter, r *http.Request) {
		id := chi.URLParam(r, "id")
		var targetType, targetID, projectID, orgID string
		pool.QueryRow(r.Context(), `
			SELECT "targetType", "targetId", "projectId", "orgId"
			FROM "CronJob" WHERE id = $1
		`, id).Scan(&targetType, &targetID, &projectID, &orgID)
		runner := snapJob.Run
		go runner(context.Background(), targetID, projectID, orgID, nil)
		writeJSON(w, 202, map[string]interface{}{"ok": true, "message": "job triggered"})
	})

	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("ok")) })

	port := os.Getenv("PORT")
	if port == "" {
		port = "8085"
	}
	log.Info().Str("port", port).Msg("cron-scheduler starting")
	http.ListenAndServe(":"+port, r)
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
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
