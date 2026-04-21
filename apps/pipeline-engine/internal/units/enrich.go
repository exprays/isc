package units

import (
	"context"
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"time"

	"isc.dev/pipeline-engine/internal/dag"
)

type EnrichUnit struct{}

type EnrichConfig struct {
	URL            string            `json:"url"`
	Method         string            `json:"method"`          // GET | POST
	Headers        map[string]string `json:"headers"`
	MergeKey       string            `json:"merge_key"`       // key in signal to merge result into
	TimeoutMs      int               `json:"timeout_ms"`
}

func (u *EnrichUnit) Execute(ctx context.Context, node dag.Node, execCtx *dag.ExecutionContext) (*dag.NodeResult, error) {
	var cfg EnrichConfig
	if err := json.Unmarshal(node.Config, &cfg); err != nil {
		return errorResult(node.ID, "invalid enrich config", err), nil
	}

	timeout := time.Duration(cfg.TimeoutMs) * time.Millisecond
	if timeout == 0 {
		timeout = 3 * time.Second
	}

	client := &http.Client{Timeout: timeout}
	method := cfg.Method
	if method == "" {
		method = "GET"
	}

	req, err := http.NewRequestWithContext(ctx, method, cfg.URL, nil)
	if err != nil {
		return errorResult(node.ID, "enrich request build failed", err), nil
	}

	for k, v := range cfg.Headers {
		req.Header.Set(k, v)
	}

	resp, err := client.Do(req)
	if err != nil {
		return errorResult(node.ID, "enrich HTTP request failed", err), nil
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(io.LimitReader(resp.Body, 64*1024))
	if resp.StatusCode >= 400 {
		return errorResult(node.ID, fmt.Sprintf("enrich returned %d", resp.StatusCode), nil), nil
	}

	var enrichData interface{}
	json.Unmarshal(body, &enrichData)

	mergeKey := cfg.MergeKey
	if mergeKey == "" {
		mergeKey = "enrichment"
	}
	execCtx.Signal[mergeKey] = enrichData

	return &dag.NodeResult{
		NodeID: node.ID, Status: "success",
		Input:  toJSON(execCtx.Signal),
		Output: toJSON(execCtx.Signal),
	}, nil
}
