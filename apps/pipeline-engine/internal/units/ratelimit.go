package units

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"isc.dev/pipeline-engine/internal/dag"
)

type RateLimitUnit struct{}

type RateLimitConfig struct {
	MaxPerWindow  int    `json:"max_per_window"`
	WindowSeconds int    `json:"window_seconds"`
	Key           string `json:"key"` // group by this signal field; blank = pipeline-level
}

func (u *RateLimitUnit) Execute(ctx context.Context, node dag.Node, execCtx *dag.ExecutionContext) (*dag.NodeResult, error) {
	var cfg RateLimitConfig
	if err := json.Unmarshal(node.Config, &cfg); err != nil {
		return errorResult(node.ID, "invalid rate_limit config", err), nil
	}

	if RedisClient == nil {
		return errorResult(node.ID, "redis not initialised", nil), nil
	}

	keyVal := "global"
	if cfg.Key != "" {
		keyVal = fmt.Sprintf("%v", execCtx.Signal[cfg.Key])
	}

	windowSec := cfg.WindowSeconds
	if windowSec == 0 {
		windowSec = 60
	}
	max := cfg.MaxPerWindow
	if max == 0 {
		max = 100
	}

	redisKey := fmt.Sprintf("rl:%s:%s", node.ID, keyVal)
	count, _ := RedisClient.Incr(ctx, redisKey).Result()
	if count == 1 {
		RedisClient.Expire(ctx, redisKey, time.Duration(windowSec)*time.Second)
	}

	if count > int64(max) {
		return &dag.NodeResult{
			NodeID: node.ID, Status: "skipped",
			Input:  toJSON(execCtx.Signal),
			Output: toJSON(map[string]interface{}{"rate_limited": true, "count": count}),
		}, nil
	}

	return &dag.NodeResult{
		NodeID: node.ID, Status: "success",
		Input: toJSON(execCtx.Signal), Output: toJSON(execCtx.Signal),
	}, nil
}
