package main

import (
	"context"
	"fmt"
	"net/http"
	"os"

	"github.com/go-chi/chi/v5"
	"github.com/go-chi/chi/v5/middleware"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/joho/godotenv"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"

	"isc.dev/api/internal/signals"
	"isc.dev/api/internal/wstoken"
	"isc.dev/api/internal/connectors"
	"isc.dev/api/internal/pipelines"
	authmw "isc.dev/api/internal/middleware"
)

func main() {
	_ = godotenv.Load("../../.env.local")

	zerolog.TimeFieldFormat = zerolog.TimeFormatUnix
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr})

	pool, err := pgxpool.New(context.Background(), os.Getenv("DATABASE_URL"))
	if err != nil {
		log.Fatal().Err(err).Msg("postgres connect failed")
	}

	sigHandler := signals.NewHandler(pool)
	wsTokenHandler := wstoken.NewHandler(pool)
	connHandler := connectors.NewHandler(pool)
	pipeHandler := pipelines.NewHandler(pool)

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Logger)
	r.Use(authmw.SupabaseJWT(os.Getenv("SUPABASE_JWT_SECRET")))

	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		fmt.Fprint(w, "ok")
	})

	r.Route("/v1", func(r chi.Router) {
		r.Get("/connectors/schema/{type}", connHandler.GetPluginSchema)

		r.Route("/orgs/{orgId}/projects/{projectId}", func(r chi.Router) {
			r.Get("/signals", sigHandler.List)
			r.Get("/signals/{signalId}", sigHandler.Get)
			r.Get("/signals/{signalId}/trace", sigHandler.Trace)
			r.Post("/ws-token", wsTokenHandler.Issue)

			r.Get("/connectors", connHandler.List)
			r.Post("/connectors", connHandler.Create)
			r.Delete("/connectors/{connectorId}", connHandler.Delete)
			r.Get("/connectors/{connectorId}/health", connHandler.Health)

			r.Post("/pipelines",                              pipeHandler.Create)
			r.Get("/pipelines",                               pipeHandler.List)
			r.Put("/pipelines/{pipelineId}",                  pipeHandler.Update)
			r.Post("/pipelines/{pipelineId}/deploy",          pipeHandler.Deploy)
			r.Get("/pipelines/{pipelineId}/runs",             pipeHandler.Runs)
			r.Get("/pipelines/{pipelineId}/commits",          pipeHandler.Commits)
		})
	})

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}

	log.Info().Str("port", port).Msg("api-gateway starting")
	if err := http.ListenAndServe(":"+port, r); err != nil {
		log.Fatal().Err(err).Msg("server error")
	}
}
