package main

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"net/http"
	"os"
	"time"

	"github.com/rs/zerolog"
	"github.com/rs/zerolog/log"
	"google.golang.org/protobuf/types/known/emptypb"

	pb "isc.dev/proto/connector"
	sdkconn "isc.dev/sdk-go/connector"
)

func main() {
	zerolog.TimeFieldFormat = zerolog.TimeFormatUnix
	log.Logger = log.Output(zerolog.ConsoleWriter{Out: os.Stderr})
	sdkconn.ServePlugin(&slackPlugin{}, "")
}

type slackPlugin struct{ pb.UnimplementedConnectorPluginServer }

func (p *slackPlugin) GetSchema(_ context.Context, _ *emptypb.Empty) (*pb.GetSchemaResponse, error) {
	return &pb.GetSchemaResponse{
		ConnectorType: "slack",
		DisplayName:   "Slack",
		Kind:          "DESTINATION",
		Fields: []*pb.SchemaField{
			{Name: "bot_token", Type: "string", Label: "Bot Token", Required: true, Secret: true,
				Description: "Slack Bot OAuth token (xoxb-...). Requires chat:write scope."},
			{Name: "channel_id", Type: "string", Label: "Channel ID", Required: true,
				Placeholder: "C0123456789",
				Description: "Slack channel ID to post signals to."},
			{Name: "template", Type: "string", Label: "Message Template", Required: false,
				Placeholder: "Signal: {{.Type}} from {{.Source}}",
				Description: "Go template for the Slack message. Leave blank for default."},
		},
	}, nil
}

func (p *slackPlugin) Health(_ context.Context, _ *pb.HealthRequest) (*pb.HealthResponse, error) {
	return &pb.HealthResponse{Healthy: true, Message: "ok"}, nil
}

func (p *slackPlugin) ValidateConfig(_ context.Context, req *pb.ValidateRequest) (*pb.ValidateResponse, error) {
	var errs []string
	if req.Config["bot_token"] == "" {
		errs = append(errs, "bot_token is required")
	}
	if req.Config["channel_id"] == "" {
		errs = append(errs, "channel_id is required")
	}
	return &pb.ValidateResponse{Valid: len(errs) == 0, Errors: errs}, nil
}

func (p *slackPlugin) Deliver(_ context.Context, req *pb.DeliverRequest) (*pb.DeliverResponse, error) {
	token     := req.Config["bot_token"]
	channelID := req.Config["channel_id"]

	var signal map[string]interface{}
	json.Unmarshal(req.Payload, &signal)

	text := fmt.Sprintf(
		"*[ISC Signal]* `%s` → `%s`\n```%s```",
		signal["source"], signal["type"],
		string(req.Payload),
	)

	body, _ := json.Marshal(map[string]interface{}{
		"channel": channelID,
		"text":    text,
	})

	httpReq, _ := http.NewRequest("POST", "https://slack.com/api/chat.postMessage", bytes.NewReader(body))
	httpReq.Header.Set("Authorization", "Bearer "+token)
	httpReq.Header.Set("Content-Type", "application/json")

	start := time.Now()
	resp, err := http.DefaultClient.Do(httpReq)
	latency := time.Since(start).Milliseconds()

	if err != nil {
		return &pb.DeliverResponse{Ok: false, Message: err.Error(), LatencyMs: latency}, nil
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return &pb.DeliverResponse{Ok: false, Message: fmt.Sprintf("slack API %d", resp.StatusCode), LatencyMs: latency}, nil
	}
	return &pb.DeliverResponse{Ok: true, LatencyMs: latency}, nil
}
