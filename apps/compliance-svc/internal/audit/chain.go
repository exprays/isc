package audit

import (
	"context"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/rs/zerolog/log"
)

type Entry struct {
	ID        string
	OrgID     string
	UserID    string
	Action    string
	Resource  string
	Meta      map[string]interface{}
	CreatedAt time.Time
}

type Chain struct {
	db *pgxpool.Pool
}

func New(db *pgxpool.Pool) *Chain {
	return &Chain{db: db}
}

// Append adds a new audit log entry with hash chaining.
func (c *Chain) Append(ctx context.Context, entry Entry) error {
	// Get previous hash
	var prevHash string
	err := c.db.QueryRow(ctx, `
		SELECT hash FROM "AuditLog"
		WHERE "orgId" = $1
		ORDER BY "createdAt" DESC
		LIMIT 1
	`, entry.OrgID).Scan(&prevHash)
	if err != nil {
		prevHash = "genesis"
	}

	metaJSON, _ := json.Marshal(entry.Meta)
	content := fmt.Sprintf("%s|%s|%s|%s|%s|%s|%s",
		entry.OrgID, entry.UserID, entry.Action,
		entry.Resource, string(metaJSON), prevHash,
		entry.CreatedAt.Format(time.RFC3339Nano),
	)
	hash := sha256.Sum256([]byte(content))
	hashHex := hex.EncodeToString(hash[:])

	_, err = c.db.Exec(ctx, `
		INSERT INTO "AuditLog"
		  ("orgId", "userId", action, resource, meta, "prevHash", hash)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
	`, entry.OrgID, entry.UserID, entry.Action,
		entry.Resource, metaJSON, prevHash, hashHex)
	if err != nil {
		return fmt.Errorf("audit append: %w", err)
	}

	// Update chain metadata
	c.db.Exec(ctx, `
		INSERT INTO "AuditChain" ("clusterId", "lastHash", length)
		SELECT s.id, $1, 1
		FROM "S1Cluster" s WHERE s."orgId" = $2
		ON CONFLICT ("clusterId") DO UPDATE
		  SET "lastHash" = $1,
		      length = "AuditChain".length + 1
	`, hashHex, entry.OrgID)

	return nil
}

// Verify re-computes all hashes and checks the chain integrity.
func (c *Chain) Verify(ctx context.Context, orgID string) (bool, []VerifyResult, error) {
	rows, err := c.db.Query(ctx, `
		SELECT id, "orgId", "userId", action, resource, meta,
		       "prevHash", hash, "createdAt"
		FROM "AuditLog"
		WHERE "orgId" = $1
		ORDER BY "createdAt" ASC
	`, orgID)
	if err != nil {
		return false, nil, err
	}
	defer rows.Close()

	type LogRow struct {
		ID        string
		OrgID     string
		UserID    string
		Action    string
		Resource  string
		Meta      json.RawMessage
		PrevHash  string
		Hash      string
		CreatedAt time.Time
	}

	var logs []LogRow
	for rows.Next() {
		var l LogRow
		rows.Scan(&l.ID, &l.OrgID, &l.UserID, &l.Action, &l.Resource,
			&l.Meta, &l.PrevHash, &l.Hash, &l.CreatedAt)
		logs = append(logs, l)
	}

	var results []VerifyResult
	valid := true
	prevHash := "genesis"

	for _, l := range logs {
		content := fmt.Sprintf("%s|%s|%s|%s|%s|%s|%s",
			l.OrgID, l.UserID, l.Action, l.Resource,
			string(l.Meta), prevHash,
			l.CreatedAt.Format(time.RFC3339Nano),
		)
		computed := sha256.Sum256([]byte(content))
		computedHex := hex.EncodeToString(computed[:])

		res := VerifyResult{
			EntryID:      l.ID,
			Action:       l.Action,
			StoredHash:   l.Hash,
			ComputedHash: computedHex,
			Valid:         computedHex == l.Hash && l.PrevHash == prevHash,
			CreatedAt:    l.CreatedAt,
		}

		if !res.Valid {
			valid = false
			log.Warn().Str("entry", l.ID).Msg("audit chain tamper detected")
		}

		prevHash = l.Hash
		results = append(results, res)
	}

	// Update chain validity in DB
	now := time.Now()
	c.db.Exec(ctx, `
		UPDATE "AuditChain" SET valid = $1, "verifiedAt" = $2
		WHERE "clusterId" IN (
			SELECT id FROM "S1Cluster" WHERE "orgId" = $3
		)
	`, valid, now, orgID)

	return valid, results, nil
}

type VerifyResult struct {
	EntryID      string    `json:"entry_id"`
	Action       string    `json:"action"`
	StoredHash   string    `json:"stored_hash"`
	ComputedHash string    `json:"computed_hash"`
	Valid        bool      `json:"valid"`
	CreatedAt    time.Time `json:"created_at"`
}
