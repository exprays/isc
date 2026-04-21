package pii

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"regexp"
	"strings"

	"github.com/jackc/pgx/v5/pgxpool"
)

type Rule struct {
	Field   string
	Action  string // "redact" | "hash" | "drop"
	Pattern *regexp.Regexp
}

type Redactor struct {
	db    *pgxpool.Pool
	rules []Rule
}

func New(db *pgxpool.Pool) *Redactor {
	return &Redactor{db: db}
}

// LoadRules fetches active PII rules for a cluster from DB.
func (r *Redactor) LoadRules(ctx context.Context, clusterID string) error {
	rows, err := r.db.Query(ctx, `
		SELECT field, action, pattern
		FROM "S1PiiRule"
		WHERE "clusterId" = $1 AND enabled = true
	`, clusterID)
	if err != nil {
		return err
	}
	defer rows.Close()

	r.rules = nil
	for rows.Next() {
		var field, action string
		var pattern *string
		rows.Scan(&field, &action, &pattern)

		rule := Rule{Field: field, Action: action}
		if pattern != nil && *pattern != "" {
			re, err := regexp.Compile(*pattern)
			if err == nil {
				rule.Pattern = re
			}
		}
		r.rules = append(r.rules, rule)
	}
	return nil
}

// Redact applies all PII rules to a signal payload.
// Returns the redacted payload and a list of fields that were modified.
func (r *Redactor) Redact(payload map[string]interface{}) (map[string]interface{}, []string) {
	result := deepCopy(payload)
	var modified []string

	for _, rule := range r.rules {
		if applyRule(result, rule) {
			modified = append(modified, rule.Field)
		}
	}
	return result, modified
}

func applyRule(data map[string]interface{}, rule Rule) bool {
	parts := strings.SplitN(rule.Field, ".", 2)
	if len(parts) == 1 {
		val, ok := data[rule.Field]
		if !ok {
			return false
		}

		// Check pattern if defined
		if rule.Pattern != nil {
			strVal := fmt.Sprintf("%v", val)
			if !rule.Pattern.MatchString(strVal) {
				return false
			}
		}

		switch rule.Action {
		case "redact":
			data[rule.Field] = "[REDACTED]"
		case "hash":
			h := sha256.Sum256([]byte(fmt.Sprintf("%v", val)))
			data[rule.Field] = "sha256:" + hex.EncodeToString(h[:])
		case "drop":
			delete(data, rule.Field)
		}
		return true
	}

	// Nested field
	nested, ok := data[parts[0]].(map[string]interface{})
	if !ok {
		return false
	}
	return applyRule(nested, Rule{
		Field:   parts[1],
		Action:  rule.Action,
		Pattern: rule.Pattern,
	})
}

func deepCopy(m map[string]interface{}) map[string]interface{} {
	b, _ := json.Marshal(m)
	var out map[string]interface{}
	json.Unmarshal(b, &out)
	return out
}
