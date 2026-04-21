package main

import (
	"context"
	"encoding/json"
	"net/http"
	"os"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
	"github.com/redis/go-redis/v9"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"

	"isc.dev/pipeline-engine/internal/queue"
	"isc.dev/pipeline-engine/internal/runner"
	"isc.dev/pipeline-engine/internal/units"
	"isc.dev/sdk-go/ratelimit"
	"isc.dev/sdk-go/tracing"
)

func main() {
	_ = godotenv.Load("../../.env.local")
	zerolog.TimeFieldFormat = zerolog.TimeFormatUnix
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr})

	pool, err := pgxpool.New(context.Background(), os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatal().Err(err).Msg("postgres failed")
	}

	opt, err := redis.ParseURL(os.Getenv("REDIS_URL"))
	if err != nil {
		log.Fatal().Err(err).Msg("redis url invalid")
	}
	opt.ReadTimeout = 10 * time.Second
	rdb := redis.NewClient(opt)

	shutdown, err := tracing.Init(context.Background(), "pipeline-engine")
	if err != nil {
		log.Warn().Err(err).Msg("tracing init failed")
	}
	defer shutdown()

	limiter := ratelimit.New(rdb, pool)

	// Inject Redis into units that need it
	units.RedisClient = rdb

	q := queue.New(rdb)
	r := runner.New(pool, q)

	// HTTP server for enqueueing + health
	router := chi.NewRouter()
	router.Use(middleware.RequestID, middleware.Recoverer, middleware.Logger)
	router.Use(tracing.Middleware("pipeline-engine"))
	router.Use(limiter.Middleware(func(r *http.Request) string {
		return "ip:" + r.RemoteAddr
	}))

	router.Post("/v1/run", func(w http.ResponseWriter, req *http.Request) {
		var job queue.Job
		if err := json.NewDecoder(req.Body).Decode(&job); err != nil {
			http.Error(w, "invalid body", 400)
			return
		}
		if err := q.Enqueue(req.Context(), job); err != nil {
			http.Error(w, "enqueue failed", 500)
			return
		}
		w.WriteHeader(http.StatusAccepted)
		json.NewEncoder(w).Encode(map[string]bool{"ok": true})
	})

	router.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("ok"))
	})

	// Start runner in background
	go r.Start(context.Background())

	port := os.Getenv("PORT")
	if port == "" {
		port = "8084"
	}
	log.Info().Str("port", port).Msg("pipeline-engine starting")
	http.ListenAndServe(":"+port, router)
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
