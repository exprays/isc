package units

import (
	"context"
	"encoding/json"

	"isc.dev/pipeline-engine/internal/dag"
)

// Unit is the interface every pipeline unit implements.
type Unit interface {
	Execute(ctx context.Context, node dag.Node, execCtx *dag.ExecutionContext) (*dag.NodeResult, error)
}

// Registry maps unit type string → Unit implementation.
var Registry = map[string]Unit{
	"filter":     &FilterUnit{},
	"transform":  &TransformUnit{},
	"branch":     &BranchUnit{},
	"enrich":     &EnrichUnit{},
	"aggregate":  &AggregateUnit{},
	"dedupe":     &DedupeUnit{},
	"delay":      &DelayUnit{},
	"rate_limit": &RateLimitUnit{},
	"log":        &LogUnit{},
}

func toJSON(v interface{}) json.RawMessage {
	b, _ := json.Marshal(v)
	return b
}
