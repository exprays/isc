package ingest

import (
	"time"
)

// Signal is the canonical ingest payload shape.
// ID is sent by the client SDK (ULID). Server validates format.
type Signal struct {
	ID        string          `json:"id"`
	Source    string          `json:"source"`
	Type      string          `json:"type"`
	SchemaV   string          `json:"schema_v"`
	Payload   interface{}     `json:"payload"`
	TraceID   string          `json:"trace_id"`
	ParentID  *string         `json:"parent_id,omitempty"`
	Tags      []string        `json:"tags"`
	EmittedAt time.Time       `json:"emitted_at"`
}

type BatchRequest struct {
	Signals []Signal `json:"signals"`
}

type IngestResponse struct {
	OK      bool     `json:"ok"`
	IDs     []string `json:"ids"`
	Error   *string  `json:"error,omitempty"`
}
