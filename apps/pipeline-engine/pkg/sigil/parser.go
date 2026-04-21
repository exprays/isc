package sigil

import (
	"fmt"
	"strings"

	"gopkg.in/yaml.v3"
)

// SigilSpec is the top-level SIGIL document.
type SigilSpec struct {
	Version    string      `yaml:"version"`    // "sigil/v1"
	Name       string      `yaml:"name"`
	Description string     `yaml:"description"`
	Assertions []Assertion `yaml:"assertions"`
}

// Assertion is a single signal-level check.
type Assertion struct {
	ID          string            `yaml:"id"`
	Description string            `yaml:"description"`
	Match       MatchSpec         `yaml:"match"`     // which signals to assert on
	Expect      []ExpectClause    `yaml:"expect"`    // what to check
	OnFail      string            `yaml:"on_fail"`   // "warn" | "error"
}

// MatchSpec filters which signals this assertion applies to.
type MatchSpec struct {
	Source string `yaml:"source"` // glob or exact, "" = all
	Type   string `yaml:"type"`   // glob or exact, "" = all
	Tags   []string `yaml:"tags"` // signal must have all these tags
}

// ExpectClause is a single check on the signal.
type ExpectClause struct {
	Field    string `yaml:"field"`    // dot-path into signal, e.g. "payload.amount"
	Operator string `yaml:"op"`       // "eq" "ne" "gt" "gte" "lt" "lte" "exists" "regex" "cel"
	Value    interface{} `yaml:"value"`
}

// Parse parses SIGIL YAML into a SigilSpec.
func Parse(yamlContent string) (*SigilSpec, error) {
	var spec SigilSpec
	if err := yaml.Unmarshal([]byte(yamlContent), &spec); err != nil {
		return nil, fmt.Errorf("sigil parse: %w", err)
	}
	if spec.Version == "" {
		spec.Version = "sigil/v1"
	}
	if len(spec.Assertions) == 0 {
		return nil, fmt.Errorf("sigil: no assertions defined")
	}
	for i, a := range spec.Assertions {
		if a.ID == "" {
			spec.Assertions[i].ID = fmt.Sprintf("assertion_%d", i+1)
		}
		if len(a.Expect) == 0 {
			return nil, fmt.Errorf("sigil: assertion %q has no expect clauses", a.ID)
		}
	}
	return &spec, nil
}

// SigilTemplate returns an example SIGIL document for the UI.
func SigilTemplate() string {
	return strings.TrimSpace(`
version: sigil/v1
name: my-assertion
description: Validate signal shape and content

assertions:
  - id: check_source
    description: Signal must come from github.webhook
    match:
      source: github.webhook
      type: push
    expect:
      - field: payload.ref
        op: exists
      - field: payload.commits
        op: exists
    on_fail: error

  - id: check_amount_positive
    description: Payment amount must be positive
    match:
      source: stripe.event
      type: payment_intent.succeeded
    expect:
      - field: payload.amount
        op: gt
        value: 0
    on_fail: warn
`)
}
