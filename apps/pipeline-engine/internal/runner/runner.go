package runner

import (
	"context"
	"encoding/json"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"

	"isc.dev/pipeline-engine/internal/dag"
	"isc.dev/pipeline-engine/internal/queue"
	"isc.dev/pipeline-engine/internal/units"
)

const defaultNodeTimeoutMs = 5000

type Runner struct {
	db    *pgxpool.Pool
	queue *queue.Queue
}

func New(db *pgxpool.Pool, q *queue.Queue) *Runner {
	return &Runner{db: db, queue: q}
}

// Start begins the worker loop — blocking.
func (r *Runner) Start(ctx context.Context) {
	log.Info().Msg("pipeline runner started")
	backoff := time.Second
	maxBackoff := 30 * time.Second

	for {
		select {
		case <-ctx.Done():
			return
		default:
			job, err := r.queue.Dequeue(ctx)
			if err != nil {
				// EOF / connection refused = Redis unavailable, back off
				errStr := err.Error()
				if errStr == "EOF" || errStr == "connect: connection refused" ||
					errStr == "i/o timeout" || errStr == "connection reset by peer" {
					log.Warn().
						Dur("backoff", backoff).
						Msg("redis unavailable, backing off")
					time.Sleep(backoff)
					if backoff < maxBackoff {
						backoff *= 2
					}
					continue
				}
				// Unexpected error — log and brief sleep
				log.Error().Err(err).Msg("dequeue error")
				time.Sleep(time.Second)
				continue
			}
			// Reset backoff on success
			backoff = time.Second

			if job == nil {
				continue // BRPop timeout, loop again
			}
			go r.process(ctx, *job)
		}
	}
}

func (r *Runner) process(ctx context.Context, job queue.Job) {
	// Load pipeline graph
	var graphJSON []byte
	var pipelineName string
	err := r.db.QueryRow(ctx, `
		SELECT graph, name FROM "Pipeline" WHERE id = $1
	`, job.PipelineID).Scan(&graphJSON, &pipelineName)
	if err != nil {
		log.Error().Err(err).Str("pipeline", job.PipelineID).Msg("pipeline not found")
		return
	}

	var graph dag.Graph
	if err := json.Unmarshal(graphJSON, &graph); err != nil {
		log.Error().Err(err).Msg("graph parse failed")
		return
	}

	// Create run record
	runID := newCUID()
	r.db.Exec(ctx, `
		INSERT INTO "PipelineRun" (id, "pipelineId", "signalId", status, shadow)
		VALUES ($1, $2, $3, 'RUNNING', $4)
	`, runID, job.PipelineID, job.SignalID, job.Shadow)

	// Parse signal
	var signal map[string]interface{}
	json.Unmarshal(job.Payload, &signal)

	execCtx := &dag.ExecutionContext{
		Signal:      signal,
		NodeResults: make(map[string]dag.NodeResult),
		Shadow:      job.Shadow,
		ProjectID:   job.ProjectID,
		PipelineID:  job.PipelineID,
		RunID:       runID,
	}

	start := time.Now()
	runErr := r.executeDAG(ctx, &graph, execCtx)
	duration := int(time.Since(start).Milliseconds())

	// Persist results
	nodeResultsJSON, _ := json.Marshal(execCtx.NodeResults)
	status := "SUCCESS"
	errMsg := ""
	if runErr != nil {
		status = "FAILED"
		errMsg = runErr.Error()
	}

	if job.Shadow {
		// Store in ShadowRun, not PipelineRun
		suppressed, _ := json.Marshal(r.collectSuppressed(execCtx))
		r.db.Exec(ctx, `
			INSERT INTO "ShadowRun" ("pipelineId", "signalId", input, "nodeResults", suppressed)
			VALUES ($1, $2, $3, $4, $5)
		`, job.PipelineID, job.SignalID, job.Payload, nodeResultsJSON, suppressed)

		r.db.Exec(ctx, `DELETE FROM "PipelineRun" WHERE id = $1`, runID)
		return
	}

	now := time.Now()
	r.db.Exec(ctx, `
		UPDATE "PipelineRun"
		SET status = $1, "finishedAt" = $2, "durationMs" = $3,
		    "nodeResults" = $4, error = $5
		WHERE id = $6
	`, status, now, duration, nodeResultsJSON, nullStr(errMsg), runID)

	log.Info().
		Str("pipeline", job.PipelineID).
		Str("run", runID).
		Str("status", status).
		Int("duration_ms", duration).
		Msg("pipeline run complete")
}

// executeDAG traverses the graph sequentially starting from root nodes.
func (r *Runner) executeDAG(ctx context.Context, graph *dag.Graph, execCtx *dag.ExecutionContext) error {
	// Find root nodes (no incoming edges)
	hasIncoming := map[string]bool{}
	for _, e := range graph.Edges {
		hasIncoming[e.Target] = true
	}

	var roots []dag.Node
	for _, n := range graph.Nodes {
		if !hasIncoming[n.ID] {
			roots = append(roots, n)
		}
	}

	for _, root := range roots {
		if err := r.executeNode(ctx, graph, root, execCtx, "default"); err != nil {
			return err
		}
	}
	return nil
}

func (r *Runner) executeNode(ctx context.Context, graph *dag.Graph, node dag.Node, execCtx *dag.ExecutionContext, incomingHandle string) error {
	unit, ok := units.Registry[node.Type]
	if !ok {
		return fmt.Errorf("unknown unit type: %s", node.Type)
	}

	timeoutMs := node.TimeoutMs
	if timeoutMs == 0 {
		timeoutMs = defaultNodeTimeoutMs
	}

	nodeCtx, cancel := context.WithTimeout(ctx, time.Duration(timeoutMs)*time.Millisecond)
	defer cancel()

	start := time.Now()
	result, err := unit.Execute(nodeCtx, node, execCtx)
	if result != nil {
		result.DurationMs = time.Since(start).Milliseconds()
		execCtx.NodeResults[node.ID] = *result
	}

	// Determine which handle to follow
	handle := "default"
	if err != nil || (result != nil && result.Status == "error") {
		handle = "on_error"
	} else if result != nil && result.Status == "skipped" {
		return nil // dead end — filter/dedupe blocked this path
	} else if node.Type == "branch" {
		// Branch result contains the handle to follow
		var branchOut map[string]interface{}
		json.Unmarshal(result.Output, &branchOut)
		if b, ok := branchOut["branch"].(string); ok {
			handle = b
		}
	}

	// Follow outgoing edges matching the handle
	for _, edge := range graph.Edges {
		if edge.Source != node.ID {
			continue
		}
		edgeHandle := edge.SourceHandle
		if edgeHandle == "" {
			edgeHandle = "default"
		}
		if edgeHandle != handle {
			continue
		}

		// Find target node
		for _, next := range graph.Nodes {
			if next.ID == edge.Target {
				if err := r.executeNode(ctx, graph, next, execCtx, handle); err != nil {
					return err
				}
			}
		}
	}

	return nil
}

func (r *Runner) collectSuppressed(execCtx *dag.ExecutionContext) []map[string]interface{} {
	// Collect any delivery-type nodes that would have fired
	var suppressed []map[string]interface{}
	for id, res := range execCtx.NodeResults {
		if res.Status == "success" {
			suppressed = append(suppressed, map[string]interface{}{
				"node_id": id, "output": res.Output,
			})
		}
	}
	return suppressed
}

func nullStr(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}

func newCUID() string {
	// Simple time-based ID for run records
	return fmt.Sprintf("run_%d", time.Now().UnixNano())
}
