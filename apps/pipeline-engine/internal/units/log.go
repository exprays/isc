package units

import (
	"context"
	"encoding/json"

	"github.com/rs/zerolog/log"

	"isc.dev/pipeline-engine/internal/dag"
)

type LogUnit struct{}

type LogConfig struct {
	Level   string `json:"level"`   // "info" | "warn" | "error"
	Message string `json:"message"` // static message prefix
}

func (u *LogUnit) Execute(_ context.Context, node dag.Node, execCtx *dag.ExecutionContext) (*dag.NodeResult, error) {
	var cfg LogConfig
	if err := json.Unmarshal(node.Config, &cfg); err != nil {
		return errorResult(node.ID, "invalid log config", err), nil
	}

	msg := cfg.Message
	if msg == "" {
		msg = "pipeline log"
	}

	event := log.Info()
	switch cfg.Level {
	case "warn":
		event = log.Warn()
	case "error":
		event = log.Error()
	}

	event.
		Str("pipeline", execCtx.PipelineID).
		Str("run", execCtx.RunID).
		Str("node", node.ID).
		Interface("signal", execCtx.Signal).
		Msg(msg)

	return &dag.NodeResult{
		NodeID: node.ID, Status: "success",
		Input: toJSON(execCtx.Signal), Output: toJSON(execCtx.Signal),
	}, nil
}
