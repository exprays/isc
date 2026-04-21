package rules

import (
	"context"
	"encoding/json"
	"math/rand"
	"strings"
	"sync"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

// RuleAction is the result of evaluating rules against a signal.
type RuleAction int

const (
	ActionPass RuleAction = iota // signal passes through (no rule matched or all rules passed)
	ActionDrop                    // signal should be dropped
)

// Rule mirrors a SignalRule row from the database.
type Rule struct {
	ID         string
	ProjectID  string
	Name       string
	Type       string  // "drop"|"sample"|"tag"|"route"|"transform"
	Priority   int
	Enabled    bool
	Conditions Condition
	Action     json.RawMessage
}

// Condition represents a single matching condition.
type Condition struct {
	Field string `json:"field"`
	Op    string `json:"op"`
	Value string `json:"value"`
}

// TagAction is the action payload for "tag" type rules.
type TagAction struct {
	Tags []string `json:"tags"`
}

// SampleAction is the action payload for "sample" type rules.
type SampleAction struct {
	Rate float64 `json:"rate"`
}

// SignalData is a minimal signal representation for rule evaluation.
type SignalData struct {
	Source  string
	Type    string
	Tags    []string
	Payload map[string]interface{}
}

// RuleResult contains the result of processing a signal through the rules engine.
type RuleResult struct {
	Action     RuleAction
	MatchedRule string   // name of the matched rule (if any)
	AddTags    []string // tags to add (from "tag" rules)
}

// Engine loads rules from the database and evaluates signals against them.
type Engine struct {
	db    *pgxpool.Pool
	mu    sync.RWMutex
	rules map[string][]*Rule // projectID -> sorted rules
	ttl   time.Duration
	fetched map[string]time.Time
}

// NewEngine creates a new rules engine with a cache TTL.
func NewEngine(db *pgxpool.Pool, ttl time.Duration) *Engine {
	return &Engine{
		db:      db,
		rules:   make(map[string][]*Rule),
		ttl:     ttl,
		fetched: make(map[string]time.Time),
	}
}

// Evaluate runs all enabled rules for a project against a signal.
// Returns the aggregate result: drop or pass, plus any tags to add.
func (e *Engine) Evaluate(ctx context.Context, projectID string, sig *SignalData) *RuleResult {
	rules := e.getRules(ctx, projectID)
	result := &RuleResult{Action: ActionPass}

	for _, rule := range rules {
		if !rule.Enabled {
			continue
		}

		if !matchCondition(&rule.Conditions, sig) {
			continue
		}

		// Update match count asynchronously
		go e.incrementMatchCount(rule.ID)

		switch rule.Type {
		case "drop":
			result.Action = ActionDrop
			result.MatchedRule = rule.Name
			return result // drop is terminal

		case "sample":
			var sa SampleAction
			if err := json.Unmarshal(rule.Action, &sa); err == nil {
				if rand.Float64() > sa.Rate {
					result.Action = ActionDrop
					result.MatchedRule = rule.Name
					return result // sampled out
				}
			}

		case "tag":
			var ta TagAction
			if err := json.Unmarshal(rule.Action, &ta); err == nil {
				result.AddTags = append(result.AddTags, ta.Tags...)
			}

		// "route" and "transform" are handled elsewhere in the pipeline
		}
	}

	return result
}

func (e *Engine) getRules(ctx context.Context, projectID string) []*Rule {
	e.mu.RLock()
	rules, ok := e.rules[projectID]
	fetchedAt, _ := e.fetched[projectID]
	e.mu.RUnlock()

	if ok && time.Since(fetchedAt) < e.ttl {
		return rules
	}

	// Fetch from DB
	freshRules := e.fetchFromDB(ctx, projectID)

	e.mu.Lock()
	e.rules[projectID] = freshRules
	e.fetched[projectID] = time.Now()
	e.mu.Unlock()

	return freshRules
}

func (e *Engine) fetchFromDB(ctx context.Context, projectID string) []*Rule {
	queryCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()

	rows, err := e.db.Query(queryCtx, `
		SELECT id, "projectId", name, type, priority, enabled, conditions, action
		FROM "SignalRule"
		WHERE "projectId" = $1 AND enabled = true
		ORDER BY priority ASC
	`, projectID)
	if err != nil {
		log.Error().Err(err).Str("project", projectID).Msg("rules: fetch failed")
		return nil
	}
	defer rows.Close()

	var rules []*Rule
	for rows.Next() {
		r := &Rule{}
		var condJSON, actionJSON []byte
		if err := rows.Scan(&r.ID, &r.ProjectID, &r.Name, &r.Type, &r.Priority, &r.Enabled, &condJSON, &actionJSON); err != nil {
			log.Error().Err(err).Msg("rules: scan failed")
			continue
		}
		if err := json.Unmarshal(condJSON, &r.Conditions); err != nil {
			log.Error().Err(err).Str("rule", r.ID).Msg("rules: bad conditions JSON")
			continue
		}
		r.Action = actionJSON
		rules = append(rules, r)
	}

	return rules
}

func (e *Engine) incrementMatchCount(ruleID string) {
	ctx, cancel := context.WithTimeout(context.Background(), 2*time.Second)
	defer cancel()

	_, err := e.db.Exec(ctx, `
		UPDATE "SignalRule"
		SET "matchCount" = "matchCount" + 1,
		    "lastMatchAt" = now()
		WHERE id = $1
	`, ruleID)
	if err != nil {
		log.Error().Err(err).Str("rule", ruleID).Msg("rules: increment match count failed")
	}
}

// Invalidate clears the rule cache for a project.
func (e *Engine) Invalidate(projectID string) {
	e.mu.Lock()
	delete(e.rules, projectID)
	delete(e.fetched, projectID)
	e.mu.Unlock()
}

// matchCondition evaluates a single condition against signal data.
func matchCondition(cond *Condition, sig *SignalData) bool {
	var fieldValue string

	switch cond.Field {
	case "source":
		fieldValue = sig.Source
	case "type":
		fieldValue = sig.Type
	case "tags":
		// For tags, check if any tag matches
		for _, tag := range sig.Tags {
			if matchOp(cond.Op, tag, cond.Value) {
				return true
			}
		}
		return false
	default:
		// Handle payload.* fields
		if strings.HasPrefix(cond.Field, "payload.") {
			key := strings.TrimPrefix(cond.Field, "payload.")
			if v, ok := sig.Payload[key]; ok {
				if s, ok := v.(string); ok {
					fieldValue = s
				} else {
					// Marshal non-string values for comparison
					b, _ := json.Marshal(v)
					fieldValue = string(b)
				}
			}
		}
	}

	return matchOp(cond.Op, fieldValue, cond.Value)
}

func matchOp(op, fieldValue, condValue string) bool {
	switch op {
	case "eq":
		return fieldValue == condValue
	case "neq":
		return fieldValue != condValue
	case "contains":
		return strings.Contains(fieldValue, condValue)
	case "starts_with":
		return strings.HasPrefix(fieldValue, condValue)
	case "regex":
		// For safety, we do basic contains matching for now
		// Full regex support would need regexp.Compile with caching
		return strings.Contains(fieldValue, condValue)
	default:
		return false
	}
}
