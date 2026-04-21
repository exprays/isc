package units

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/google/cel-go/cel"

	"isc.dev/pipeline-engine/internal/dag"
)

type FilterUnit struct{}

type FilterConfig struct {
	Expression string `json:"expression"` // CEL expression, e.g. signal.source == "github.webhook"
}

func (u *FilterUnit) Execute(_ context.Context, node dag.Node, execCtx *dag.ExecutionContext) (*dag.NodeResult, error) {
	var cfg FilterConfig
	if err := json.Unmarshal(node.Config, &cfg); err != nil {
		return errorResult(node.ID, "invalid filter config", err), nil
	}

	env, err := cel.NewEnv(
		cel.Variable("signal", cel.MapType(cel.StringType, cel.DynType)),
	)
	if err != nil {
		return errorResult(node.ID, "CEL env error", err), nil
	}

	ast, iss := env.Compile(cfg.Expression)
	if iss.Err() != nil {
		return errorResult(node.ID, "CEL compile error", iss.Err()), nil
	}

	prg, err := env.Program(ast)
	if err != nil {
		return errorResult(node.ID, "CEL program error", err), nil
	}

	out, _, err := prg.Eval(map[string]interface{}{
		"signal": execCtx.Signal,
	})
	if err != nil {
		return errorResult(node.ID, "CEL eval error", err), nil
	}

	passed, ok := out.Value().(bool)
	if !ok {
		return errorResult(node.ID, "CEL expression must return bool", fmt.Errorf("got %T", out.Value())), nil
	}

	input := toJSON(execCtx.Signal)
	if !passed {
		return &dag.NodeResult{
			NodeID: node.ID, Status: "skipped",
			Input: input, Output: toJSON(map[string]bool{"passed": false}),
		}, nil
	}

	return &dag.NodeResult{
		NodeID: node.ID, Status: "success",
		Input: input, Output: toJSON(execCtx.Signal),
	}, nil
}

func errorResult(nodeID, msg string, err error) *dag.NodeResult {
	errStr := msg
	if err != nil {
		errStr = fmt.Sprintf("%s: %s", msg, err.Error())
	}
	return &dag.NodeResult{NodeID: nodeID, Status: "error", Error: errStr}
}
