package scheduler

import (
	"context"
	"encoding/json"
	"fmt"
	"sync"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/robfig/cron/v3"
	"github.com/rs/zerolog/log"
)

type Scheduler struct {
	db      *pgxpool.Pool
	cron    *cron.Cron
	mu      sync.RWMutex
	entries map[string]cron.EntryID // cronJobId → cron entry
	runners map[string]JobRunner
}

// JobRunner is a function that executes when a cron fires.
type JobRunner func(ctx context.Context, targetID, projectID, orgID string, meta map[string]string) error

func New(db *pgxpool.Pool) *Scheduler {
	return &Scheduler{
		db:      db,
		cron:    cron.New(cron.WithSeconds()),
		entries: make(map[string]cron.EntryID),
		runners: make(map[string]JobRunner),
	}
}

// RegisterRunner registers a handler for a targetType.
func (s *Scheduler) RegisterRunner(targetType string, fn JobRunner) {
	s.runners[targetType] = fn
}

// Start loads all enabled cron jobs from DB and begins the scheduler.
func (s *Scheduler) Start(ctx context.Context) error {
	if err := s.loadFromDB(ctx); err != nil {
		return fmt.Errorf("load cron jobs: %w", err)
	}
	s.cron.Start()
	log.Info().Msg("cron scheduler started")

	// Reload every 30s to pick up newly created jobs
	go func() {
		ticker := time.NewTicker(30 * time.Second)
		defer ticker.Stop()
		for {
			select {
			case <-ctx.Done():
				return
			case <-ticker.C:
				if err := s.Sync(ctx); err != nil {
					log.Error().Err(err).Msg("cron sync failed")
				}
			}
		}
	}()
	return nil
}

func (s *Scheduler) Stop() {
	s.cron.Stop()
}

// Sync reloads cron jobs from DB — adds new, removes deleted.
func (s *Scheduler) Sync(ctx context.Context) error {
	type Row struct {
		ID         string
		Pattern    string
		TargetType string
		TargetID   string
		ProjectID  string
		OrgID      string
		Enabled    bool
	}

	rows, err := s.db.Query(ctx, `
		SELECT id, pattern, "targetType", "targetId", "projectId", "orgId", enabled
		FROM "CronJob"
	`)
	if err != nil {
		return err
	}
	defer rows.Close()

	seen := map[string]bool{}
	for rows.Next() {
		var r Row
		rows.Scan(&r.ID, &r.Pattern, &r.TargetType, &r.TargetID,
			&r.ProjectID, &r.OrgID, &r.Enabled)
		seen[r.ID] = true

		s.mu.RLock()
		_, exists := s.entries[r.ID]
		s.mu.RUnlock()

		if exists && !r.Enabled {
			s.remove(r.ID)
			continue
		}
		if !exists && r.Enabled {
			s.add(r.ID, r.Pattern, r.TargetType, r.TargetID, r.ProjectID, r.OrgID)
		}
	}

	// Remove jobs that no longer exist in DB
	s.mu.Lock()
	for id, entryID := range s.entries {
		if !seen[id] {
			s.cron.Remove(entryID)
			delete(s.entries, id)
		}
	}
	s.mu.Unlock()

	return nil
}

func (s *Scheduler) loadFromDB(ctx context.Context) error {
	rows, err := s.db.Query(ctx, `
		SELECT id, pattern, "targetType", "targetId", "projectId", "orgId"
		FROM "CronJob" WHERE enabled = true
	`)
	if err != nil {
		return err
	}
	defer rows.Close()

	for rows.Next() {
		var id, pattern, targetType, targetID, projectID, orgID string
		rows.Scan(&id, &pattern, &targetType, &targetID, &projectID, &orgID)
		s.add(id, pattern, targetType, targetID, projectID, orgID)
	}
	return nil
}

func (s *Scheduler) add(id, pattern, targetType, targetID, projectID, orgID string) {
	runner, ok := s.runners[targetType]
	if !ok {
		log.Warn().Str("type", targetType).Msg("no runner registered for target type")
		return
	}

	entryID, err := s.cron.AddFunc(pattern, func() {
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Minute)
		defer cancel()

		log.Info().Str("job", id).Str("target", targetID).Msg("cron job firing")
		start := time.Now()

		runErr := runner(ctx, targetID, projectID, orgID, nil)
		status := "success"
		if runErr != nil {
			status = "failed"
			log.Error().Err(runErr).Str("job", id).Msg("cron job failed")
		}

		next := s.cron.Entry(s.entries[id]).Next
		s.db.Exec(ctx, `
			UPDATE "CronJob"
			SET "lastRunAt" = $1, "lastStatus" = $2, "nextRunAt" = $3
			WHERE id = $4
		`, start, status, next, id)
	})

	if err != nil {
		log.Error().Err(err).Str("pattern", pattern).Msg("invalid cron pattern")
		return
	}

	// Set initial nextRunAt
	next := s.cron.Entry(entryID).Next
	s.db.Exec(context.Background(), `
		UPDATE "CronJob" SET "nextRunAt" = $1 WHERE id = $2
	`, next, id)

	s.mu.Lock()
	s.entries[id] = entryID
	s.mu.Unlock()

	log.Info().Str("job", id).Str("pattern", pattern).Msg("cron job registered")
}

func (s *Scheduler) remove(id string) {
	s.mu.Lock()
	defer s.mu.Unlock()
	if entryID, ok := s.entries[id]; ok {
		s.cron.Remove(entryID)
		delete(s.entries, id)
		log.Info().Str("job", id).Msg("cron job removed")
	}
}

// NextRuns returns the next N scheduled times for a cron pattern.
func NextRuns(pattern string, n int) ([]time.Time, error) {
	p, err := cron.NewParser(cron.Second | cron.Minute | cron.Hour |
		cron.Dom | cron.Month | cron.Dow).Parse(pattern)
	if err != nil {
		// Try standard 5-field cron
		p, err = cron.NewParser(cron.Minute | cron.Hour |
			cron.Dom | cron.Month | cron.Dow).Parse(pattern)
		if err != nil {
			return nil, err
		}
	}
	times := make([]time.Time, n)
	t := time.Now()
	for i := range times {
		t = p.Next(t)
		times[i] = t
	}
	return times, nil
}

func toMeta(v interface{}) map[string]string {
	b, _ := json.Marshal(v)
	m := map[string]string{}
	json.Unmarshal(b, &m)
	return m
}
