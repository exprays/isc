package ratelimit

import (
	"testing"
)

func TestWildcardMatch(t *testing.T) {
	tests := []struct {
		pattern string
		s       string
		want    bool
	}{
		{"POST /v1/signals", "POST /v1/signals", true},
		{"POST /v1/signals", "GET /v1/signals", false},
		{"POST /v1/orgs/*/signals", "POST /v1/orgs/123/signals", true},
		{"POST /v1/orgs/*/signals", "POST /v1/orgs/abc/signals", true},
		{"POST /v1/orgs/*/signals", "GET /v1/orgs/123/signals", false},
		{"POST /v1/signals/*", "POST /v1/signals/batch", true},
		{"*/healthz", "GET /healthz", true},
		{"*/healthz", "POST /healthz", true},
	}

	for _, tt := range tests {
		if got := ExportedWildcardMatch(tt.pattern, tt.s); got != tt.want {
			t.Errorf("wildcardMatch(%q, %q) = %v; want %v", tt.pattern, tt.s, got, tt.want)
		}
	}
}
