package middleware

import (
	"context"
	"crypto/ecdsa"
	"crypto/elliptic"
	"encoding/base64"
	"encoding/json"
	"fmt"
	"math/big"
	"net/http"
	"strings"

	"github.com/golang-jwt/jwt/v5"
	"github.com/rs/zerolog/log"
)

type contextKey string

const ClaimsKey contextKey = "supabase_claims"

type SupabaseClaims struct {
	Sub   string `json:"sub"`
	Email string `json:"email"`
	Role  string `json:"role"`
}

func SupabaseJWT(secret string) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			// Skip auth for ingest (uses API key) and webhooks
			if strings.HasPrefix(r.URL.Path, "/v1/ingest") ||
				strings.HasPrefix(r.URL.Path, "/v1/webhooks") ||
				r.URL.Path == "/healthz" {
				next.ServeHTTP(w, r)
				return
			}

			authHeader := r.Header.Get("Authorization")
			if !strings.HasPrefix(authHeader, "Bearer ") {
				http.Error(w, "unauthorized", http.StatusUnauthorized)
				return
			}

			tokenStr := strings.TrimPrefix(authHeader, "Bearer ")
			token, err := jwt.Parse(tokenStr, func(t *jwt.Token) (interface{}, error) {
				alg := t.Method.Alg()
				log.Info().Str("alg", alg).Msg("verifying token algorithm")

				// Support HMAC (Legacy)
				if _, ok := t.Method.(*jwt.SigningMethodHMAC); ok {
					// Supabase secrets are often base64 encoded
					if decoded, err := base64.StdEncoding.DecodeString(secret); err == nil {
						return decoded, nil
					}
					return []byte(secret), nil
				}
				// Support ECDSA (Newer)
				if _, ok := t.Method.(*jwt.SigningMethodECDSA); ok {
					if strings.HasPrefix(strings.TrimSpace(secret), "{") {
						var jwk struct {
							X   string `json:"x"`
							Y   string `json:"y"`
							Crv string `json:"crv"`
						}
						if err := json.Unmarshal([]byte(secret), &jwk); err == nil {
							// Decode base64url coordinates
							xb, _ := base64.RawURLEncoding.DecodeString(jwk.X)
							yb, _ := base64.RawURLEncoding.DecodeString(jwk.Y)
							
							pubKey := &ecdsa.PublicKey{
								Curve: elliptic.P256(),
								X:     new(big.Int).SetBytes(xb),
								Y:     new(big.Int).SetBytes(yb),
							}
							return pubKey, nil
						}
					}
					
					keyBytes := []byte(secret)
					if !strings.Contains(secret, "-----BEGIN PUBLIC KEY-----") {
						cleanSecret := strings.ReplaceAll(secret, "\n", "")
						cleanSecret = strings.ReplaceAll(cleanSecret, "\r", "")
						keyBytes = []byte("-----BEGIN PUBLIC KEY-----\n" + cleanSecret + "\n-----END PUBLIC KEY-----")
					}
					return jwt.ParseECPublicKeyFromPEM(keyBytes)
				}
				return nil, fmt.Errorf("unexpected signing method: %v", t.Header["alg"])
			})
			if err != nil {
				log.Error().Err(err).Msg("JWT parse failed")
				http.Error(w, "unauthorized", http.StatusUnauthorized)
				return
			}
			if !token.Valid {
				log.Error().Msg("JWT token invalid")
				http.Error(w, "unauthorized", http.StatusUnauthorized)
				return
			}

			claims, ok := token.Claims.(jwt.MapClaims)
			if !ok {
				http.Error(w, "unauthorized", http.StatusUnauthorized)
				return
			}

			sc := SupabaseClaims{}
			if sub, ok := claims["sub"].(string); ok {
				sc.Sub = sub
			}
			if email, ok := claims["email"].(string); ok {
				sc.Email = email
			}
			if role, ok := claims["role"].(string); ok {
				sc.Role = role
			}

			// Also set user_id for handlers that might expect it
			ctx := context.WithValue(r.Context(), ClaimsKey, sc)
			ctx = context.WithValue(ctx, "user_id", sc.Sub)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}
