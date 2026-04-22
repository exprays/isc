package tracing

import (
	"context"
	"fmt"
	"net/http"
	"os"
	"strings"
	"time"

	"github.com/rs/zerolog/log"
	"go.opentelemetry.io/contrib/instrumentation/net/http/otelhttp"
	"go.opentelemetry.io/otel"
	"go.opentelemetry.io/otel/attribute"
	"go.opentelemetry.io/otel/exporters/otlp/otlptrace/otlptracegrpc"
	"go.opentelemetry.io/otel/propagation"
	"go.opentelemetry.io/otel/sdk/resource"
	sdktrace "go.opentelemetry.io/otel/sdk/trace"
	semconv "go.opentelemetry.io/otel/semconv/v1.21.0"
	"go.opentelemetry.io/otel/trace"
)

const (
	HeaderTraceID = "X-ISC-Trace-ID"
	HeaderSpanID  = "X-ISC-Span-ID"
)

// Init initialises the OpenTelemetry tracer with OTLP explorer (GCP compatible).
// Returns a shutdown function — call it on service exit.
func Init(ctx context.Context, serviceName string) (func(), error) {
	gcpProject := os.Getenv("GCP_PROJECT_ID")
	endpoint := "cloudtrace.googleapis.com:443"
	if gcpProject == "" || strings.HasPrefix(gcpProject, "placeholder") {
		// Fall back to noop for local dev or placeholder configs
		return initNoop(), nil
	}

	exp, err := otlptracegrpc.New(ctx,
		otlptracegrpc.WithEndpoint(endpoint),
	)
	if err != nil {
		return initNoop(), fmt.Errorf("trace exporter: %w", err)
	}

	res, _ := resource.New(ctx,
		resource.WithAttributes(
			semconv.ServiceName(serviceName),
			semconv.ServiceVersion("0.1.0"),
			attribute.String("gcp.project_id", gcpProject),
		),
	)

	tp := sdktrace.NewTracerProvider(
		sdktrace.WithBatcher(exp),
		sdktrace.WithResource(res),
		sdktrace.WithSampler(sdktrace.AlwaysSample()),
	)

	otel.SetTracerProvider(tp)
	otel.SetTextMapPropagator(propagation.NewCompositeTextMapPropagator(
		propagation.TraceContext{}, // W3C traceparent
		propagation.Baggage{},
	))

	log.Info().Str("service", serviceName).Msg("tracing initialised")

	return func() {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		tp.Shutdown(ctx)
	}, nil
}

func initNoop() func() {
	log.Warn().Msg("GCP_PROJECT_ID not set — tracing disabled")
	return func() {}
}

// Middleware wraps an HTTP handler with OTel tracing + ISC trace headers.
func Middleware(serviceName string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		// OTel HTTP instrumentation
		otelHandler := otelhttp.NewHandler(next, serviceName)

		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			span := trace.SpanFromContext(r.Context())
			sc := span.SpanContext()

			// Inject ISC custom headers
			if sc.IsValid() {
				w.Header().Set(HeaderTraceID, sc.TraceID().String())
				w.Header().Set(HeaderSpanID, sc.SpanID().String())
			}

			// Also accept X-ISC-Trace-ID from client and attach to context
			if clientTraceID := r.Header.Get(HeaderTraceID); clientTraceID != "" {
				r = r.WithContext(WithISCTraceID(r.Context(), clientTraceID))
			}

			otelHandler.ServeHTTP(w, r)
		})
	}
}

// ── Context helpers ───────────────────────────────────────────────────────────

type contextKey string

const iscTraceIDKey contextKey = "isc_trace_id"

func WithISCTraceID(ctx context.Context, traceID string) context.Context {
	return context.WithValue(ctx, iscTraceIDKey, traceID)
}

func ISCTraceIDFromCtx(ctx context.Context) string {
	v, _ := ctx.Value(iscTraceIDKey).(string)
	return v
}

// StartSpan starts a named span on the global tracer.
func StartSpan(ctx context.Context, name string, attrs ...attribute.KeyValue) (context.Context, trace.Span) {
	tracer := otel.Tracer("isc")
	return tracer.Start(ctx, name, trace.WithAttributes(attrs...))
}
