package ratelimit

import (
	"context"
	"fmt"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"github.com/rs/zerolog/log"
)

type Rule struct {
	MaxRequests int
	WindowSec   int
	BurstMax    int
}

type Limiter struct {
	rdb   *redis.Client
	db    *pgxpool.Pool
	rules map[string]Rule // endpoint pattern → rule
}

func New(rdb *redis.Client, db *pgxpool.Pool) *Limiter {
	l := &Limiter{
		rdb:   rdb,
		db:    db,
		rules: make(map[string]Rule),
	}
	// Load rules immediately, refresh every 60s
	l.reload(context.Background())
	go func() {
		ticker := time.NewTicker(60 * time.Second)
		for range ticker.C {
			l.reload(context.Background())
		}
	}()
	return l
}

func (l *Limiter) reload(ctx context.Context) {
	rows, err := l.db.Query(ctx, `
		SELECT endpoint, "maxRequests", "windowSec", "burstMax"
		FROM "RateLimitRule" WHERE enabled = true
	`)
	if err != nil {
		log.Error().Err(err).Msg("rate limit rules reload failed")
		return
	}
	defer rows.Close()

	rules := make(map[string]Rule)
	for rows.Next() {
		var endpoint string
		var r Rule
		if err := rows.Scan(&endpoint, &r.MaxRequests, &r.WindowSec, &r.BurstMax); err != nil {
			log.Error().Err(err).Msg("failed to scan rate limit rule")
			continue
		}
		rules[endpoint] = r
	}
	l.rules = rules
}

// Middleware returns a Chi-compatible rate limiting middleware.
// keyFn extracts the rate limit key from the request (e.g. API key, user ID, IP).
func (l *Limiter) Middleware(keyFn func(r *http.Request) string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			rule := l.matchRule(r.Method, r.URL.Path)
			if rule == nil {
				next.ServeHTTP(w, r)
				return
			}

			key := keyFn(r)
			window := time.Duration(rule.WindowSec) * time.Second
			allowed, remaining, resetAt, err := l.slidingWindow(r.Context(), key, r.Method+" "+r.URL.Path, rule.MaxRequests, window)
			if err != nil {
				log.Error().Err(err).Msg("rate limit check failed")
				next.ServeHTTP(w, r)
				return
			}

			w.Header().Set("X-RateLimit-Limit", strconv.Itoa(rule.MaxRequests))
			w.Header().Set("X-RateLimit-Remaining", strconv.Itoa(remaining))
			w.Header().Set("X-RateLimit-Reset", strconv.FormatInt(resetAt, 10))

			if !allowed {
				retryAfter := int(time.Until(time.Unix(resetAt, 0)).Seconds()) + 1
				w.Header().Set("Retry-After", strconv.Itoa(retryAfter))
				w.Header().Set("Content-Type", "application/json")
				w.WriteHeader(http.StatusTooManyRequests)
				fmt.Fprintf(w, `{"ok":false,"error":{"code":"RATE_LIMIT_EXCEEDED","message":"Too many requests. Retry after %ds.","retry_after":%d}}`,
					retryAfter, retryAfter)
				return
			}

			next.ServeHTTP(w, r)
		})
	}
}

// slidingWindow implements a Redis sliding window counter.
// Returns: allowed, remaining, resetUnix, error
func (l *Limiter) slidingWindow(ctx context.Context, key, endpoint string, max int, window time.Duration) (bool, int, int64, error) {
	if l.rdb == nil {
		return true, max, time.Now().Add(window).Unix(), nil
	}

	now := time.Now()
	windowStart := now.Add(-window)
	redisKey := fmt.Sprintf("rl:%s:%s", endpoint, key)
	resetAt := now.Add(window).Unix()

	pipe := l.rdb.Pipeline()
	pipe.ZRemRangeByScore(ctx, redisKey, "0", strconv.FormatInt(windowStart.UnixMilli(), 10))
	pipe.ZCard(ctx, redisKey)
	pipe.ZAdd(ctx, redisKey, redis.Z{Score: float64(now.UnixMilli()), Member: fmt.Sprintf("%d", now.UnixNano())})
	pipe.Expire(ctx, redisKey, window+time.Second)

	results, err := pipe.Exec(ctx)
	if err != nil {
		return true, max, resetAt, err
	}

	count := results[1].(*redis.IntCmd).Val()
	remaining := max - int(count)
	if remaining < 0 {
		remaining = 0
	}

	return int64(count) < int64(max), remaining, resetAt, nil
}

// matchRule finds the best matching rule for a method+path.
// Supports wildcards: "POST /v1/orgs/*/signals"
func (l *Limiter) matchRule(method, path string) *Rule {
	key := method + " " + path

	// Exact match first
	if r, ok := l.rules[key]; ok {
		return &r
	}

	// Wildcard match
	for pattern, r := range l.rules {
		if wildcardMatch(pattern, key) {
			rc := r
			return &rc
		}
	}
	return nil
}

func wildcardMatch(pattern, s string) bool {
	parts := strings.Split(pattern, "*")
	if len(parts) == 1 {
		return pattern == s
	}
	if !strings.HasPrefix(s, parts[0]) {
		return false
	}
	s = s[len(parts[0]):]
	for _, part := range parts[1:] {
		idx := strings.Index(s, part)
		if idx < 0 {
			return false
		}
		s = s[idx+len(part):]
	}
	return true
}
