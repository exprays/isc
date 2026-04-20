package auth

import (
	"context"
	"fmt"
	"time"

	"github.com/jackc/pgx/v5/pgxpool"
)

// ValidateWSToken checks the one-time token, marks it used, returns projectID.
func ValidateWSToken(ctx context.Context, db *pgxpool.Pool, token string) (string, error) {
	var projectID string
	var expiresAt time.Time
	var used bool

	err := db.QueryRow(ctx, `
		SELECT "projectId", "expiresAt", used
		FROM "WsToken"
		WHERE token = $1
	`, token).Scan(&projectID, &expiresAt, &used)
	if err != nil {
		return "", err
	}
	if used {
		return "", fmt.Errorf("token already used")
	}
	if time.Now().After(expiresAt) {
		return "", fmt.Errorf("token expired")
	}

	_, err = db.Exec(ctx, `UPDATE "WsToken" SET used = true WHERE token = $1`, token)
	return projectID, err
}
