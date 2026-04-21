package main

import (
	"context"
	"net/http"
	"os"
	"time"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/joho/godotenv"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"

	"isc.dev/signal-ingest/internal/config"
	"isc.dev/signal-ingest/internal/db"
	"isc.dev/signal-ingest/internal/ingest"
	"isc.dev/signal-ingest/internal/rules"
	"isc.dev/sdk-go/ratelimit"
	"isc.dev/sdk-go/tracing"
)

func main() {
	_ = godotenv.Load("../../.env.local")

	zerolog.TimeFieldFormat = zerolog.TimeFormatUnix
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr})

	pool := db.MustConnect(os.Getenv("DATABASE_URL"))
	rdb := db.MustRedis(os.Getenv("REDIS_URL"))

	shutdown, err := tracing.Init(context.Background(), "signal-ingest")
	if err != nil {
		log.Warn().Err(err).Msg("tracing init failed")
	}
	defer shutdown()

	limiter := ratelimit.New(rdb, pool)

	// Initialize config store (30s cache TTL — picks up frontend changes quickly)
	cfgStore := config.NewConfigStore(pool, 30*time.Second)

	// Initialize rules engine (30s cache TTL)
	rulesEngine := rules.NewEngine(pool, 30*time.Second)

	h := ingest.NewHandler(pool, rdb, cfgStore, rulesEngine)

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Logger)
	r.Use(tracing.Middleware("signal-ingest"))
	r.Use(limiter.Middleware(func(r *http.Request) string {
		if key := r.Header.Get("X-ISC-Project-Key"); key != "" {
			return "apikey:" + key
		}
		return "ip:" + r.RemoteAddr
	}))

	r.Post("/v1/signals",      h.IngestOne)
	r.Post("/v1/signals/batch", h.IngestBatch)
	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		w.Write([]byte("ok"))
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8081"
	}
	log.Info().Str("port", port).Msg("signal-ingest starting")
	if err := http.ListenAndServe(":"+port, r); err != nil {
		log.Fatal().Err(err).Msg("server error")
	}
}
