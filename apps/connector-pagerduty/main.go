package main

import (
	"context"
	"encoding/json"
	"math/rand"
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
	sdkconn.ServePlugin(&pagerdutyPlugin{}, "")
}

type pagerdutyPlugin struct {
	pb.UnimplementedConnectorPluginServer
}

func (p *pagerdutyPlugin) GetSchema(_ context.Context, _ *emptypb.Empty) (*pb.GetSchemaResponse, error) {
	return &pb.GetSchemaResponse{
		ConnectorType: "pagerduty",
		DisplayName:   "PagerDuty",
		Kind:          "SOURCE",
		Fields: []*pb.SchemaField{
			{
				Name:        "webhook_secret",
				Type:        "string",
				Label:       "Webhook Secret",
				Required:    false,
				Description: "Verification secret if using secured webhooks.",
				Secret:      true,
			},
		},
	}, nil
}

func (p *pagerdutyPlugin) Health(_ context.Context, _ *pb.HealthRequest) (*pb.HealthResponse, error) {
	return &pb.HealthResponse{Healthy: true, Message: "ok", LatencyMs: 0}, nil
}

func (p *pagerdutyPlugin) ValidateConfig(_ context.Context, req *pb.ValidateRequest) (*pb.ValidateResponse, error) {
	// Simple validation for stub
	return &pb.ValidateResponse{Valid: true}, nil
}

func (p *pagerdutyPlugin) HandleWebhook(_ context.Context, req *pb.WebhookRequest) (*pb.WebhookResponse, error) {
	id := generateULID()
	signal := map[string]interface{}{
		"id":         id,
		"source":     "pagerduty.webhook",
		"type":       "event",
		"payload":    string(req.Body),
		"trace_id":   id,
		"tags":       []string{"pagerduty"},
		"emitted_at": time.Now().UTC().Format(time.RFC3339Nano),
	}
	signalBytes, _ := json.Marshal(signal)

	// This is a stub, just logging and return OK for now
	log.Info().
		Str("id", id).
		RawJSON("signal", signalBytes).
		Msg("stub: received pagerduty webhook signal")

	return &pb.WebhookResponse{Ok: true, Message: "stub: ingested"}, nil
}

func generateULID() string {
	return ulid.MustNew(ulid.Timestamp(time.Now()), rand.New(rand.NewSource(time.Now().UnixNano()))).String()
}
