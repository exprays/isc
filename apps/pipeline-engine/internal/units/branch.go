package units

import (
	"context"
	"encoding/json"
	"fmt"

	"github.com/google/cel-go/cel"

	"isc.dev/pipeline-engine/internal/dag"
)

type BranchUnit struct{}

type BranchConfig struct {
	Condition string `json:"condition"` // CEL — returns bool; true edge vs false edge
}

// Branch sets a special key in the signal so the runner knows which edge to follow.
func (u *BranchUnit) Execute(_ context.Context, node dag.Node, execCtx *dag.ExecutionContext) (*dag.NodeResult, error) {
	var cfg BranchConfig
	if err := json.Unmarshal(node.Config, &cfg); err != nil {
		return errorResult(node.ID, "invalid branch config", err), nil
	}

	env, err := cel.NewEnv(
		cel.Variable("signal", cel.MapType(cel.StringType, cel.DynType)),
	)
	if err != nil {
		return errorResult(node.ID, "CEL env error", err), nil
	}

	ast, iss := env.Compile(cfg.Condition)
	if iss.Err() != nil {
		return errorResult(node.ID, "CEL compile error", iss.Err()), nil
	}

	prg, err := env.Program(ast)
	if err != nil {
		return errorResult(node.ID, "CEL program error", err), nil
	}

	out, _, err := prg.Eval(map[string]interface{}{"signal": execCtx.Signal})
	if err != nil {
		return errorResult(node.ID, "CEL eval error", err), nil
	}

	result, ok := out.Value().(bool)
	if !ok {
		return errorResult(node.ID, "branch condition must return bool", fmt.Errorf("got %T", out.Value())), nil
	}

	handle := "false"
	if result {
		handle = "true"
	}

	return &dag.NodeResult{
		NodeID: node.ID, Status: "success",
		Input:  toJSON(execCtx.Signal),
		Output: toJSON(map[string]interface{}{"branch": handle, "signal": execCtx.Signal}),
	}, nil
}
