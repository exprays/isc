package units

import (
	"context"
	"encoding/json"
	"time"

	"isc.dev/pipeline-engine/internal/dag"
)

type DelayUnit struct{}

type DelayConfig struct {
	DelayMs int `json:"delay_ms"`
}

func (u *DelayUnit) Execute(ctx context.Context, node dag.Node, execCtx *dag.ExecutionContext) (*dag.NodeResult, error) {
	var cfg DelayConfig
	if err := json.Unmarshal(node.Config, &cfg); err != nil {
		return errorResult(node.ID, "invalid delay config", err), nil
	}

	delay := time.Duration(cfg.DelayMs) * time.Millisecond
	if delay > 30*time.Second {
		delay = 30 * time.Second // hard cap
	}

	select {
	case <-time.After(delay):
	case <-ctx.Done():
		return errorResult(node.ID, "delay cancelled", ctx.Err()), nil
	}

	return &dag.NodeResult{
		NodeID: node.ID, Status: "success",
		Input: toJSON(execCtx.Signal), Output: toJSON(execCtx.Signal),
	}, nil
}
