package circuit

import (
	"context"
	"fmt"
	"time"

	"github.com/redis/go-redis/v9"
)

type State string

const (
	StateClosed   State = "CLOSED"
	StateOpen     State = "OPEN"
	StateHalfOpen State = "HALF_OPEN"
)

const (
	failureThreshold  = 5               // failures before OPEN
	halfOpenTimeout   = 30 * time.Second // time before trying HALF_OPEN
	halfOpenSuccesses = 2               // successes in HALF_OPEN before CLOSED
)

type Breaker struct {
	rdb         *redis.Client
	connectorID string
}

func New(rdb *redis.Client, connectorID string) *Breaker {
	return &Breaker{rdb: rdb, connectorID: connectorID}
}

func (b *Breaker) key(suffix string) string {
	return fmt.Sprintf("circuit:%s:%s", b.connectorID, suffix)
}

func (b *Breaker) State(ctx context.Context) State {
	state, err := b.rdb.Get(ctx, b.key("state")).Result()
	if err != nil {
		return StateClosed
	}
	return State(state)
}

func (b *Breaker) RecordSuccess(ctx context.Context) error {
	state := b.State(ctx)

	if state == StateHalfOpen {
		count, _ := b.rdb.Incr(ctx, b.key("half_open_successes")).Result()
		if count >= halfOpenSuccesses {
			return b.transition(ctx, StateClosed)
		}
	}

	// Reset failure counter on success in closed state
	b.rdb.Del(ctx, b.key("failures"))
	return nil
}

func (b *Breaker) RecordFailure(ctx context.Context) error {
	state := b.State(ctx)

	if state == StateHalfOpen {
		return b.transition(ctx, StateOpen)
	}

	count, _ := b.rdb.Incr(ctx, b.key("failures")).Result()
	b.rdb.Expire(ctx, b.key("failures"), 10*time.Minute)

	if count >= failureThreshold {
		return b.transition(ctx, StateOpen)
	}
	return nil
}

func (b *Breaker) Allow(ctx context.Context) bool {
	state := b.State(ctx)

	switch state {
	case StateClosed:
		return true
	case StateOpen:
		// Check if half-open timeout has passed
		openAt, err := b.rdb.Get(ctx, b.key("opened_at")).Int64()
		if err != nil {
			return false
		}
		if time.Now().UnixMilli()-openAt >= halfOpenTimeout.Milliseconds() {
			b.transition(ctx, StateHalfOpen)
			return true
		}
		return false
	case StateHalfOpen:
		return true
	}
	return true
}

func (b *Breaker) transition(ctx context.Context, state State) error {
	pipe := b.rdb.Pipeline()
	pipe.Set(ctx, b.key("state"), string(state), 0)
	if state == StateOpen {
		pipe.Set(ctx, b.key("opened_at"), time.Now().UnixMilli(), 0)
		pipe.Del(ctx, b.key("half_open_successes"))
	}
	if state == StateClosed {
		pipe.Del(ctx, b.key("failures"))
		pipe.Del(ctx, b.key("half_open_successes"))
		pipe.Del(ctx, b.key("opened_at"))
	}
	_, err := pipe.Exec(ctx)
	return err
}
