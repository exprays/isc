package connector

import (
	"bytes"
	"context"
	"crypto/hmac"
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"fmt"
	"net"
	"net/http"
	"os"
	"os/signal"
	"syscall"

	"github.com/rs/zerolog/log"
	"google.golang.org/grpc"
	"google.golang.org/grpc/reflection"

	pb "isc.dev/proto/connector"
)

// Plugin is the interface every connector must implement.
// Embed UnimplementedConnectorPluginServer and override what you need.
type Plugin interface {
	pb.ConnectorPluginServer
}

// ServePlugin starts the gRPC server on the given socket path.
// Called from each connector's main().
func ServePlugin(plugin Plugin, socketPath string) {
	if socketPath == "" {
		socketPath = os.Getenv("ISC_PLUGIN_SOCKET")
	}
	if socketPath == "" {
		log.Fatal().Msg("ISC_PLUGIN_SOCKET not set")
	}

	lis, err := net.Listen("unix", socketPath)
	if err != nil {
		log.Fatal().Err(err).Str("socket", socketPath).Msg("failed to listen")
	}

	srv := grpc.NewServer()
	pb.RegisterConnectorPluginServer(srv, plugin)
	reflection.Register(srv)

	log.Info().Str("socket", socketPath).Msg("connector plugin ready")

	// Graceful shutdown
	quit := make(chan os.Signal, 1)
	signal.Notify(quit, syscall.SIGTERM, syscall.SIGINT)
	go func() {
		<-quit
		log.Info().Msg("connector plugin shutting down")
		srv.GracefulStop()
	}()

	if err := srv.Serve(lis); err != nil {
		log.Fatal().Err(err).Msg("grpc serve error")
	}
}

// GenerateWebhookSecret generates a cryptographically random hex secret.
func GenerateWebhookSecret() (string, error) {
	b := make([]byte, 32)
	if _, err := rand.Read(b); err != nil {
		return "", err
	}
	return hex.EncodeToString(b), nil
}

// VerifyHMAC verifies an HMAC-SHA256 signature.
func VerifyHMAC(body []byte, signature, secret string) bool {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write(body)
	expected := "sha256=" + hex.EncodeToString(mac.Sum(nil))
	return hmac.Equal([]byte(expected), []byte(signature))
}

// SignPayload signs an outbound payload for destination connectors.
func SignPayload(body []byte, secret string) string {
	mac := hmac.New(sha256.New, []byte(secret))
	mac.Write(body)
	return "sha256=" + hex.EncodeToString(mac.Sum(nil))
}

// EmitToISC sends a signal to the ISC ingest endpoint.
func EmitToISC(ctx context.Context, ingestURL, projectKey string, payload []byte) error {
	req, err := http.NewRequestWithContext(ctx, "POST", ingestURL+"/signals", bytes.NewReader(payload))
	if err != nil {
		return err
	}
	req.Header.Set("Content-Type", "application/json")
	req.Header.Set("X-ISC-Project-Key", projectKey)

	resp, err := http.DefaultClient.Do(req)
	if err != nil {
		return err
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return fmt.Errorf("ingest returned %d", resp.StatusCode)
	}
	return nil
}
