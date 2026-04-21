package dag

import "encoding/json"

// Graph is the stored DAG structure (matches Pipeline.graph in DB).
type Graph struct {
	Nodes []Node `json:"nodes"`
	Edges []Edge `json:"edges"`
}

type Node struct {
	ID         string          `json:"id"`
	Type       string          `json:"type"`     // "filter","transform","branch","enrich","aggregate","dedupe","delay","rate_limit","log"
	Config     json.RawMessage `json:"config"`
	TimeoutMs  int             `json:"timeout_ms"` // 0 = use default (5000ms)
	Label      string          `json:"label"`
}

type Edge struct {
	ID          string `json:"id"`
	Source      string `json:"source"`       // node ID
	Target      string `json:"target"`       // node ID
	SourceHandle string `json:"source_handle"` // "default" | "on_error" | "true" | "false"
}

// NodeResult is stored per-node after execution.
type NodeResult struct {
	NodeID    string          `json:"node_id"`
	Status    string          `json:"status"` // "success"|"error"|"skipped"
	Input     json.RawMessage `json:"input"`
	Output    json.RawMessage `json:"output"`
	Error     string          `json:"error,omitempty"`
	DurationMs int64          `json:"duration_ms"`
}

// ExecutionContext flows through the DAG.
type ExecutionContext struct {
	Signal     map[string]interface{}
	NodeResults map[string]NodeResult
	Shadow     bool
	ProjectID  string
	PipelineID string
	RunID      string
}
