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

	"isc.dev/api/internal/connectors"
	"isc.dev/api/internal/labs"
	authmw "isc.dev/api/internal/middleware"
	"isc.dev/api/internal/pipelines"
	"isc.dev/api/internal/s1"
	"isc.dev/api/internal/signals"
	"isc.dev/api/internal/wstoken"

	"isc.dev/pipeline-engine/pkg/sigil"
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
		log.Fatal().Err(err).Msg("postgres connect failed")
	}

	var rdb *redis.Client
	if redisURL := os.Getenv("REDIS_URL"); redisURL != "" {
		opt, err := redis.ParseURL(redisURL)
		if err != nil {
			log.Warn().Err(err).Msg("redis url invalid, rate limiting disabled")
			rdb = redis.NewClient(&redis.Options{Addr: "localhost:6379"})
		} else {
			rdb = redis.NewClient(opt)
		}
	} else {
		log.Warn().Msg("REDIS_URL not set, rate limiting disabled")
		rdb = redis.NewClient(&redis.Options{Addr: "localhost:6379"})
	}

	shutdown, err := tracing.Init(context.Background(), "api-gateway")
	if err != nil {
		log.Warn().Err(err).Msg("tracing init failed")
	}
	defer shutdown()

	limiter := ratelimit.New(rdb, pool)

	sigHandler := signals.NewHandler(pool)
	wsTokenHandler := wstoken.NewHandler(pool)
	connHandler := connectors.NewHandler(pool)
	pipeHandler := pipelines.NewHandler(pool)
	labHandler := labs.NewHandler(pool)
	s1Handler := s1.NewHandler(pool)

	labs.SigilParse = func(s string) (interface{}, error) { return sigil.Parse(s) }
	labs.SigilEval = func(ctx context.Context, spec interface{}, signal map[string]interface{}) []labs.SigilResultShim {
		s, ok := spec.(*sigil.SigilSpec)
		if !ok {
			return nil
		}
		res := sigil.Evaluate(ctx, s, signal)
		var out []labs.SigilResultShim
		for _, r := range res {
			out = append(out, labs.SigilResultShim{
				AssertionID: r.AssertionID,
				SignalID:    r.SignalID,
				Status:      r.Status,
				Message:     r.Message,
				Detail:      r.Detail,
			})
		}
		return out
	}

	r := chi.NewRouter()
	r.Use(middleware.RequestID)
	r.Use(middleware.Recoverer)
	r.Use(middleware.Logger)
	r.Use(tracing.Middleware("api-gateway"))
	r.Use(limiter.Middleware(func(r *http.Request) string {
		if key := r.Header.Get("X-ISC-Project-Key"); key != "" {
			return "apikey:" + key
		}
		if key := r.Header.Get("X-ISC-API-Key"); key != "" {
			return "s1key:" + key
		}
		if auth := r.Header.Get("Authorization"); auth != "" {
			return "jwt:" + auth[len("Bearer "):min(len(auth), 40)]
		}
		return "ip:" + r.RemoteAddr
	}))
	r.Use(authmw.SupabaseJWT(os.Getenv("SUPABASE_JWT_SECRET")))

	r.Get("/healthz", func(w http.ResponseWriter, r *http.Request) {
		w.WriteHeader(http.StatusOK)
		fmt.Fprint(w, "ok")
	})

	r.Route("/v1", func(r chi.Router) {
		r.Get("/connectors/schema/{type}", connHandler.GetPluginSchema)
		r.Get("/labs/shared/{token}", labHandler.GetSharedSession)

		r.Route("/orgs/{orgId}/s1", func(r chi.Router) {
			r.Post("/provision",           s1Handler.Provision)
			r.Get("/cluster",              s1Handler.GetCluster)
			r.Get("/pii-rules",            s1Handler.ListPiiRules)
			r.Post("/pii-rules",           s1Handler.CreatePiiRule)
			r.Delete("/pii-rules/{ruleId}", s1Handler.DeletePiiRule)
			r.Get("/audit",                s1Handler.GetAuditLog)
			r.Post("/audit/verify",        s1Handler.VerifyAuditChain)
			r.Get("/sla",                  s1Handler.GetSLA)
			r.Post("/api-keys",            s1Handler.CreateAPIKey)
			r.Get("/api-keys",             s1Handler.ListAPIKeys)
			r.Delete("/api-keys/{keyId}",  s1Handler.RevokeAPIKey)
			r.Get("/usage",                s1Handler.GetUsage)
			r.Post("/usage/snapshot",      s1Handler.SnapshotUsage)
			r.Post("/usage/invoice",       s1Handler.InvoiceUsage)
			r.Get("/compliance",           s1Handler.ComplianceChecklist)
		})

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

			r.Post("/lab-sessions",                                          labHandler.CreateSession)
			r.Get("/lab-sessions",                                           labHandler.ListSessions)
			r.Get("/lab-sessions/{sessionId}",                               labHandler.GetSession)
			r.Post("/lab-sessions/{sessionId}/share",                        labHandler.IssueShareToken)
			r.Post("/lab-sessions/{sessionId}/replay",                       labHandler.Replay)
			r.Post("/lab-sessions/{sessionId}/chaos",                        labHandler.UpsertChaos)
			r.Get("/lab-sessions/{sessionId}/chaos",                         labHandler.GetChaos)
			r.Post("/lab-sessions/{sessionId}/assertions",                   labHandler.CreateAssertion)
			r.Get("/lab-sessions/{sessionId}/assertions",                    labHandler.ListAssertions)
			r.Post("/lab-sessions/{sessionId}/assertions/{assertionId}/run", labHandler.RunAssertion)
			r.Post("/lab-sessions/{sessionId}/diff",                         labHandler.ComputeDiff)
			r.Get("/snapshots",                                              labHandler.ListSnapshots)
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

func min(a, b int) int {
	if a < b {
		return a
	}
	return b
}
