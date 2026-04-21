package main

import (
	"context"
	"encoding/json"
	"net/http"
	"os"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"

	"isc.dev/compliance-svc/internal/audit"
	"isc.dev/compliance-svc/internal/pii"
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

	shutdown, err := tracing.Init(context.Background(), "compliance-svc")
	if err != nil {
		log.Warn().Err(err).Msg("tracing init failed")
	}
	defer shutdown()

	limiter := ratelimit.New(rdb, pool)

	redactor := pii.New(pool)
	chain    := audit.New(pool)

	r := chi.NewRouter()
	r.Use(middleware.RequestID, middleware.Recoverer, middleware.Logger)
	r.Use(tracing.Middleware("compliance-svc"))
	r.Use(limiter.Middleware(func(r *http.Request) string {
		return "ip:" + r.RemoteAddr
	}))

	// ── PII Redaction ─────────────────────────────────────────────────────────

	r.Post("/v1/redact", func(w http.ResponseWriter, r *http.Request) {
		var req struct {
			ClusterID string                 `json:"cluster_id"`
			Payload   map[string]interface{} `json:"payload"`
		}
		json.NewDecoder(r.Body).Decode(&req)

		if err := redactor.LoadRules(r.Context(), req.ClusterID); err != nil {
			writeError(w, 500, "load rules failed: "+err.Error())
			return
		}

		redacted, modified := redactor.Redact(req.Payload)
		writeJSON(w, 200, map[string]interface{}{
			"ok":       true,
			"payload":  redacted,
			"modified": modified,
		})
	})

	// ── Audit Chain ───────────────────────────────────────────────────────────

	r.Post("/v1/audit/append", func(w http.ResponseWriter, r *http.Request) {
		var entry audit.Entry
		json.NewDecoder(r.Body).Decode(&entry)

		if err := chain.Append(r.Context(), entry); err != nil {
			writeError(w, 500, "append failed: "+err.Error())
			return
		}
		writeJSON(w, 201, map[string]interface{}{"ok": true})
	})

	r.Post("/v1/audit/verify", func(w http.ResponseWriter, r *http.Request) {
		var req struct{ OrgID string `json:"org_id"` }
		json.NewDecoder(r.Body).Decode(&req)

		valid, results, err := chain.Verify(r.Context(), req.OrgID)
		if err != nil {
			writeError(w, 500, "verify failed: "+err.Error())
			return
		}
		writeJSON(w, 200, map[string]interface{}{
			"ok":      true,
			"valid":   valid,
			"entries": len(results),
			"results": results,
		})
	})

	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) { w.Write([]byte("ok")) })

	port := os.Getenv("PORT")
	if port == "" {
		port = "8086"
	}
	log.Info().Str("port", port).Msg("compliance-svc starting")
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
