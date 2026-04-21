package main

import (
	"context"
	"net/http"
	"os"

	"github.com/getsentry/sentry-go"
	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
	"github.com/redis/go-redis/v9"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"

	"isc.dev/connector-worker/internal/manager"
	"isc.dev/connector-worker/internal/webhook"
	"isc.dev/connector-worker/internal/delivery"
	"isc.dev/sdk-go/ratelimit"
	"isc.dev/sdk-go/tracing"
)

func main() {
	_ = godotenv.Load("../../.env.local")
	zerolog.TimeFieldFormat = zerolog.TimeFormatUnix
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr})

	if dsn := os.Getenv("SENTRY_DSN"); dsn != "" {
		sentry.Init(sentry.ClientOptions{Dsn: dsn})
	}

	pool, err := pgxpool.New(context.Background(), os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatal().Err(err).Msg("postgres failed")
	}

	opt, err := redis.ParseURL(os.Getenv("REDIS_URL"))
	if err != nil {
		log.Fatal().Err(err).Msg("redis url invalid")
	}
	rdb := redis.NewClient(opt)

	shutdown, err := tracing.Init(context.Background(), "connector-worker")
	if err != nil {
		log.Warn().Err(err).Msg("tracing init failed")
	}
	defer shutdown()

	limiter := ratelimit.New(rdb, pool)

	pluginDir := os.Getenv("ISC_PLUGIN_DIR")
	if pluginDir == "" {
		pluginDir = "./plugins"
	}
	sockDir := os.Getenv("ISC_SOCKET_DIR")
	if sockDir == "" {
		sockDir = "/tmp/isc-sockets"
	}
	os.MkdirAll(sockDir, 0755)

	mgr := manager.New(pluginDir, sockDir)
	wh  := webhook.New(pool, mgr)
	_    = delivery.New(pool, rdb, mgr)

	// Log available plugins at startup
	if files, err := os.ReadDir(pluginDir); err == nil {
		available := []string{}
		for _, f := range files {
			if !f.IsDir() {
				available = append(available, f.Name())
			}
		}
		log.Info().Strs("plugins", available).Msg("discovered connector plugins")
	}

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Logger)
	r.Use(tracing.Middleware("connector-worker"))
	r.Use(limiter.Middleware(func(r *http.Request) string {
		return "ip:" + r.RemoteAddr
	}))

	r.Post("/webhooks/{connectorId}", wh.Receive)
	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("ok"))
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8083"
	}
	log.Info().Str("port", port).Msg("connector-worker starting")
	http.ListenAndServe(":"+port, r)
}

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
