package units

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"isc.dev/pipeline-engine/internal/dag"
)

type DedupeUnit struct{}

type DedupeConfig struct {
	Key       string `json:"key"`        // signal field to dedupe on (default: "id")
	WindowSeconds int `json:"window_seconds"` // default: 300
}

func (u *DedupeUnit) Execute(ctx context.Context, node dag.Node, execCtx *dag.ExecutionContext) (*dag.NodeResult, error) {
	var cfg DedupeConfig
	if err := json.Unmarshal(node.Config, &cfg); err != nil {
		return errorResult(node.ID, "invalid dedupe config", err), nil
	}

	if RedisClient == nil {
		return errorResult(node.ID, "redis not initialised", nil), nil
	}

	dedupeKey := cfg.Key
	if dedupeKey == "" {
		dedupeKey = "id"
	}
	windowSec := cfg.WindowSeconds
	if windowSec == 0 {
		windowSec = 300
	}

	val := fmt.Sprintf("%v", execCtx.Signal[dedupeKey])
	redisKey := fmt.Sprintf("dedupe:%s:%s", node.ID, val)

	set, err := RedisClient.SetNX(ctx, redisKey, "1", time.Duration(windowSec)*time.Second).Result()
	if err != nil {
		return errorResult(node.ID, "redis error", err), nil
	}

	if !set {
		return &dag.NodeResult{
			NodeID: node.ID, Status: "skipped",
			Input:  toJSON(execCtx.Signal),
			Output: toJSON(map[string]interface{}{"duplicate": true, "key": val}),
		}, nil
	}

	return &dag.NodeResult{
		NodeID: node.ID, Status: "success",
		Input: toJSON(execCtx.Signal), Output: toJSON(execCtx.Signal),
	}, nil
}
