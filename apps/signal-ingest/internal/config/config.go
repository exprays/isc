package config

import (
	"context"
	"sync"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

// ProjectConfig mirrors the SignalConfig table in Prisma.
// Loaded from DB and cached per project with periodic refresh.
type ProjectConfig struct {
	ProjectID         string
	RetentionDays     int
	MaxPayloadBytes   int
	SamplingRate      float64
	BatchMaxSize      int
	SchemaEnforcement string // "off"|"warn"|"reject"
	SchemaDriftAlerts bool
	DedupeWindowSec   int
	DedupeEnabled     bool
	RateLimitPerMin   int
	RateLimitBurstMax int
	AutoTaggingEnabled bool
	SignalTtlEnabled  bool
	DefaultTtlHours   int
}

// DefaultConfig returns sensible defaults when no SignalConfig row exists.
func DefaultConfig(projectID string) *ProjectConfig {
	return &ProjectConfig{
		ProjectID:         projectID,
		RetentionDays:     7,
		MaxPayloadBytes:   1 << 20, // 1MB
		SamplingRate:      1.0,
		BatchMaxSize:      100,
		SchemaEnforcement: "warn",
		SchemaDriftAlerts: true,
		DedupeWindowSec:   300,
		DedupeEnabled:     false,
		RateLimitPerMin:   10000,
		RateLimitBurstMax: 500,
		AutoTaggingEnabled: false,
		SignalTtlEnabled:  false,
		DefaultTtlHours:   168,
	}
}

// ConfigStore caches project configs with a TTL-based refresh.
type ConfigStore struct {
	db      *pgxpool.Pool
	mu      sync.RWMutex
	configs map[string]*cachedConfig
	ttl     time.Duration
}

type cachedConfig struct {
	config   *ProjectConfig
	fetchedAt time.Time
}

// NewConfigStore creates a config store that caches configs and refreshes
// them from the database every `ttl` duration.
func NewConfigStore(db *pgxpool.Pool, ttl time.Duration) *ConfigStore {
	return &ConfigStore{
		db:      db,
		configs: make(map[string]*cachedConfig),
		ttl:     ttl,
	}
}

// Get returns the config for a project. If not cached or stale, fetches from DB.
// Falls back to defaults if no DB row exists.
func (s *ConfigStore) Get(ctx context.Context, projectID string) *ProjectConfig {
	s.mu.RLock()
	cached, ok := s.configs[projectID]
	s.mu.RUnlock()

	if ok && time.Since(cached.fetchedAt) < s.ttl {
		return cached.config
	}

	// Fetch from DB
	cfg := s.fetchFromDB(ctx, projectID)

	s.mu.Lock()
	s.configs[projectID] = &cachedConfig{
		config:   cfg,
		fetchedAt: time.Now(),
	}
	s.mu.Unlock()

	return cfg
}

// Invalidate clears the cache for a specific project (e.g. after config update).
func (s *ConfigStore) Invalidate(projectID string) {
	s.mu.Lock()
	delete(s.configs, projectID)
	s.mu.Unlock()
}

func (s *ConfigStore) fetchFromDB(ctx context.Context, projectID string) *ProjectConfig {
	queryCtx, cancel := context.WithTimeout(ctx, 3*time.Second)
	defer cancel()

	row := s.db.QueryRow(queryCtx, `
		SELECT
			"projectId",
			"retentionDays",
			"maxPayloadBytes",
			"samplingRate",
			"batchMaxSize",
			"schemaEnforcement",
			"schemaDriftAlerts",
			"dedupeWindowSec",
			"dedupeEnabled",
			"rateLimitPerMin",
			"rateLimitBurstMax",
			"autoTaggingEnabled",
			"signalTtlEnabled",
			"defaultTtlHours"
		FROM "SignalConfig"
		WHERE "projectId" = $1
	`, projectID)

	cfg := &ProjectConfig{}
	err := row.Scan(
		&cfg.ProjectID,
		&cfg.RetentionDays,
		&cfg.MaxPayloadBytes,
		&cfg.SamplingRate,
		&cfg.BatchMaxSize,
		&cfg.SchemaEnforcement,
		&cfg.SchemaDriftAlerts,
		&cfg.DedupeWindowSec,
		&cfg.DedupeEnabled,
		&cfg.RateLimitPerMin,
		&cfg.RateLimitBurstMax,
		&cfg.AutoTaggingEnabled,
		&cfg.SignalTtlEnabled,
		&cfg.DefaultTtlHours,
	)

	if err != nil {
		// No config row or query error — use defaults
		log.Debug().
			Str("project", projectID).
			Err(err).
			Msg("using default signal config")
		return DefaultConfig(projectID)
	}

	return cfg
}
