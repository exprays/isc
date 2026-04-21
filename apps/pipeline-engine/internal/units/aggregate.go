package units

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"

	"isc.dev/pipeline-engine/internal/dag"
)

// AggregateUnit requires Redis — injected via package-level var.
var RedisClient *redis.Client

type AggregateUnit struct{}

type AggregateConfig struct {
	WindowType    string `json:"window_type"`    // "tumbling" | "sliding"
	WindowSeconds int    `json:"window_seconds"`
	GroupBy       string `json:"group_by"`       // signal field to group by
	Accumulate    string `json:"accumulate"`     // "count" | "sum" | "collect"
	SumField      string `json:"sum_field"`      // required for "sum"
}

func (u *AggregateUnit) Execute(ctx context.Context, node dag.Node, execCtx *dag.ExecutionContext) (*dag.NodeResult, error) {
	var cfg AggregateConfig
	if err := json.Unmarshal(node.Config, &cfg); err != nil {
		return errorResult(node.ID, "invalid aggregate config", err), nil
	}

	if RedisClient == nil {
		return errorResult(node.ID, "redis not initialised for aggregate unit", nil), nil
	}

	groupVal := fmt.Sprintf("%v", execCtx.Signal[cfg.GroupBy])
	windowKey := fmt.Sprintf("agg:%s:%s:%s", node.ID, cfg.GroupBy, groupVal)
	ttl := time.Duration(cfg.WindowSeconds) * time.Second

	var result interface{}

	switch cfg.Accumulate {
	case "count":
		count, _ := RedisClient.Incr(ctx, windowKey).Result()
		RedisClient.Expire(ctx, windowKey, ttl)
		result = map[string]interface{}{"count": count, "group": groupVal}

	case "sum":
		val, _ := toFloat(execCtx.Signal[cfg.SumField])
		RedisClient.IncrByFloat(ctx, windowKey, val)
		RedisClient.Expire(ctx, windowKey, ttl)
		sum, _ := RedisClient.Get(ctx, windowKey).Float64()
		result = map[string]interface{}{"sum": sum, "group": groupVal, "field": cfg.SumField}

	case "collect":
		b, _ := json.Marshal(execCtx.Signal)
		RedisClient.RPush(ctx, windowKey, b)
		RedisClient.Expire(ctx, windowKey, ttl)
		items, _ := RedisClient.LRange(ctx, windowKey, 0, -1).Result()
		result = map[string]interface{}{"count": len(items), "group": groupVal}

	default:
		return errorResult(node.ID, "unknown accumulate type: "+cfg.Accumulate, nil), nil
	}

	execCtx.Signal["_aggregate"] = result

	return &dag.NodeResult{
		NodeID: node.ID, Status: "success",
		Input: toJSON(execCtx.Signal), Output: toJSON(result),
	}, nil
}

func toFloat(v interface{}) (float64, bool) {
	switch n := v.(type) {
	case float64:
		return n, true
	case int:
		return float64(n), true
	default:
		return 0, false
	}
}
