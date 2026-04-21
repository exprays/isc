package units

import (
	"context"
	"encoding/json"

	jsonata "github.com/blues/jsonata-go"

	"isc.dev/pipeline-engine/internal/dag"
)

type TransformUnit struct{}

type TransformConfig struct {
	Expression string `json:"expression"` // JSONata expression
}

func (u *TransformUnit) Execute(_ context.Context, node dag.Node, execCtx *dag.ExecutionContext) (*dag.NodeResult, error) {
	var cfg TransformConfig
	if err := json.Unmarshal(node.Config, &cfg); err != nil {
		return errorResult(node.ID, "invalid transform config", err), nil
	}

	expr, err := jsonata.Compile(cfg.Expression)
	if err != nil {
		return errorResult(node.ID, "JSONata compile error", err), nil
	}

	result, err := expr.Eval(execCtx.Signal)
	if err != nil {
		return errorResult(node.ID, "JSONata eval error", err), nil
	}

	// Update signal in execution context with transformed result
	if transformed, ok := result.(map[string]interface{}); ok {
		execCtx.Signal = transformed
	}

	return &dag.NodeResult{
		NodeID: node.ID, Status: "success",
		Input:  toJSON(execCtx.Signal),
		Output: toJSON(result),
	}, nil
}
