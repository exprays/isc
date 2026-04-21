package queue

import (
	"context"
	"encoding/json"
	"time"

	"github.com/redis/go-redis/v9"
)

const (
	PipelineQueueKey = "isc:pipeline:queue"
	DeadLetterKey    = "isc:pipeline:dlq"
)

type Job struct {
	PipelineID string          `json:"pipeline_id"`
	SignalID   string          `json:"signal_id"`
	ProjectID  string          `json:"project_id"`
	Payload    json.RawMessage `json:"payload"`
	Shadow     bool            `json:"shadow"`
	EnqueuedAt time.Time       `json:"enqueued_at"`
}

type Queue struct {
	rdb *redis.Client
}

func New(rdb *redis.Client) *Queue {
	return &Queue{rdb: rdb}
}

func (q *Queue) Enqueue(ctx context.Context, job Job) error {
	b, err := json.Marshal(job)
	if err != nil {
		return err
	}
	return q.rdb.LPush(ctx, PipelineQueueKey, b).Err()
}

// Dequeue blocks until a job is available (BRPOP with 5s timeout).
func (q *Queue) Dequeue(ctx context.Context) (*Job, error) {
	result, err := q.rdb.BRPop(ctx, 5*time.Second, PipelineQueueKey).Result()
	if err != nil {
		if err == redis.Nil {
			return nil, nil
		}
		return nil, err
	}

	var job Job
	if err := json.Unmarshal([]byte(result[1]), &job); err != nil {
		return nil, err
	}
	return &job, nil
}

func (q *Queue) SendToDeadLetter(ctx context.Context, job Job, reason string) error {
	type DLQEntry struct {
		Job    Job    `json:"job"`
		Reason string `json:"reason"`
		At     time.Time `json:"at"`
	}
	b, _ := json.Marshal(DLQEntry{Job: job, Reason: reason, At: time.Now()})
	return q.rdb.LPush(ctx, DeadLetterKey, b).Err()
}
