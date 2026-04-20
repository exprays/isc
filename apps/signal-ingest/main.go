package main

import (
	"net/http"
	"os"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/joho/godotenv"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"

	"isc.dev/signal-ingest/internal/db"
	"isc.dev/signal-ingest/internal/ingest"
)

func main() {
	_ = godotenv.Load("../../.env.local")

	zerolog.TimeFieldFormat = zerolog.TimeFormatUnix
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr})

	pool := db.MustConnect(os.Getenv("DATABASE_URL"))
	rdb  := db.MustRedis(os.Getenv("REDIS_URL"))

	h := ingest.NewHandler(pool, rdb)

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Logger)

	r.Post("/v1/signals",   h.IngestOne)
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
