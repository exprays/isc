package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"math/rand"
	"net/http"
	"os"
	"time"

	"github.com/oklog/ulid/v2"
	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"
	"google.golang.org/protobuf/types/known/emptypb"

	pb "isc.dev/proto/connector"
	sdkconn "isc.dev/sdk-go/connector"
)

func main() {
	zerolog.TimeFieldFormat = zerolog.TimeFormatUnix
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr})
	sdkconn.ServePlugin(&httpPlugin{}, "")
}

type httpPlugin struct{ pb.UnimplementedConnectorPluginServer }

func (p *httpPlugin) GetSchema(_ context.Context, _ *emptypb.Empty) (*pb.GetSchemaResponse, error) {
	return &pb.GetSchemaResponse{
		ConnectorType: "http",
		DisplayName:   "Generic HTTP",
		Kind:          "SOURCE",
		Fields: []*pb.SchemaField{
			{Name: "mode", Type: "select", Label: "Mode", Required: true,
				Options: []string{"push", "pull"}, Description: "Push: external system POSTs to ISC. Pull: ISC polls your URL."},
			{Name: "poll_url", Type: "string", Label: "Poll URL", Required: false,
				Placeholder: "https://api.example.com/events",
				Description: "Required for pull mode. ISC polls this URL."},
			{Name: "poll_interval_seconds", Type: "number", Label: "Poll Interval (s)", Required: false,
				Placeholder: "60", Description: "How often to poll (pull mode only)."},
			{Name: "auth_header", Type: "string", Label: "Auth Header", Required: false,
				Secret: true, Placeholder: "Bearer my-token",
				Description: "Authorization header value for pull requests."},
			{Name: "signal_type", Type: "string", Label: "Signal Type", Required: true,
				Placeholder: "http.event", Description: "Type tag for signals ingested from this source."},
		},
	}, nil
}

func (p *httpPlugin) Health(_ context.Context, _ *pb.HealthRequest) (*pb.HealthResponse, error) {
	return &pb.HealthResponse{Healthy: true, Message: "ok"}, nil
}

func (p *httpPlugin) ValidateConfig(_ context.Context, req *pb.ValidateRequest) (*pb.ValidateResponse, error) {
	var errs []string
	if req.Config["mode"] == "" {
		errs = append(errs, "mode is required")
	}
	if req.Config["mode"] == "pull" && req.Config["poll_url"] == "" {
		errs = append(errs, "poll_url is required for pull mode")
	}
	if req.Config["signal_type"] == "" {
		errs = append(errs, "signal_type is required")
	}
	return &pb.ValidateResponse{Valid: len(errs) == 0, Errors: errs}, nil
}

func (p *httpPlugin) HandleWebhook(_ context.Context, req *pb.WebhookRequest) (*pb.WebhookResponse, error) {
	// push mode
	var payload map[string]interface{}
	if err := json.Unmarshal(req.Body, &payload); err != nil {
		payload = map[string]interface{}{"raw": string(req.Body)}
	}

	id := ulid.MustNew(ulid.Timestamp(time.Now()), rand.New(rand.NewSource(time.Now().UnixNano()))).String()
	signal := map[string]interface{}{
		"id": id, "source": "http.push", "type": "http.event",
		"schema_v": "1.0.0", "payload": payload, "trace_id": id,
		"tags": []string{"http"}, "emitted_at": time.Now().UTC().Format(time.RFC3339Nano),
	}
	b, _ := json.Marshal(signal)
	if err := sdkconn.EmitToISC(context.Background(), os.Getenv("ISC_INGEST_URL"), os.Getenv("ISC_INGEST_KEY"), b); err != nil {
		return &pb.WebhookResponse{Ok: false, Message: err.Error()}, nil
	}
	return &pb.WebhookResponse{Ok: true}, nil
}

// Deliver is used for HTTP destination (outbound webhook)
func (p *httpPlugin) Deliver(_ context.Context, req *pb.DeliverRequest) (*pb.DeliverResponse, error) {
	url := req.Config["url"]
	if url == "" {
		return &pb.DeliverResponse{Ok: false, Message: "url not configured"}, nil
	}

	// Sign outbound payload
	secret := req.Config["hmac_secret"]
	sig := sdkconn.SignPayload(req.Payload, secret)

	httpReq, _ := http.NewRequest("POST", url, bytes.NewReader(req.Payload))
	httpReq.Header.Set("Content-Type", "application/json")
	httpReq.Header.Set("X-ISC-Signature", sig)

	start := time.Now()
	resp, err := http.DefaultClient.Do(httpReq)
	latency := time.Since(start).Milliseconds()

	if err != nil {
		return &pb.DeliverResponse{Ok: false, Message: err.Error(), LatencyMs: latency}, nil
	}
	defer resp.Body.Close()
	if resp.StatusCode >= 400 {
		return &pb.DeliverResponse{Ok: false, Message: fmt.Sprintf("HTTP %d", resp.StatusCode), LatencyMs: latency}, nil
	}
	return &pb.DeliverResponse{Ok: true, LatencyMs: latency}, nil
}
