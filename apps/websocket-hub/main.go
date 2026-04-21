package main

import (
	"context"
	"net/http"
	"os"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
	"github.com/redis/go-redis/v9"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"

	"isc.dev/websocket-hub/internal/hub"
	"isc.dev/sdk-go/ratelimit"
	"isc.dev/sdk-go/tracing"
)

func main() {
	_ = godotenv.Load("../../.env.local")
	zerolog.TimeFieldFormat = zerolog.TimeFormatUnix
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr})

	pool, err := pgxpool.New(context.Background(), os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatal().Err(err).Msg("postgres connect failed")
	}

	opt, err := redis.ParseURL(os.Getenv("REDIS_URL"))
	if err != nil {
		log.Fatal().Err(err).Msg("redis url invalid")
	}
	rdb := redis.NewClient(opt)

	shutdown, err := tracing.Init(context.Background(), "websocket-hub")
	if err != nil {
		log.Warn().Err(err).Msg("tracing init failed")
	}
	defer shutdown()

	limiter := ratelimit.New(rdb, pool)

	h := hub.New(pool, rdb)

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.Recoverer)
	r.Use(tracing.Middleware("websocket-hub"))
	r.Use(limiter.Middleware(func(r *http.Request) string {
		return "ip:" + r.RemoteAddr
	}))

	r.Get("/ws", h.ServeWS)
	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("ok"))
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8082"
	}
	log.Info().Str("port", port).Msg("websocket-hub starting")
	http.ListenAndServe(":"+port, r)
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
