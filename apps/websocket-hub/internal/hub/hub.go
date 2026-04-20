package hub

import (
	"context"
	"net/http"
	"time"

	"github.com/gorilla/websocket"
	"github.com/jackc/pgx/v5/pgxpool"
	"github.com/redis/go-redis/v9"
	"github.com/rs/zerolog/log"

	"isc.dev/websocket-hub/internal/auth"
)

var upgrader = websocket.Upgrader{
	CheckOrigin:     func(r *http.Request) bool { return true },
	ReadBufferSize:  1024,
	WriteBufferSize: 4096,
}

type Hub struct {
	db  *pgxpool.Pool
	rdb *redis.Client
}

func New(db *pgxpool.Pool, rdb *redis.Client) *Hub {
	return &Hub{db: db, rdb: rdb}
}

func (h *Hub) ServeWS(w http.ResponseWriter, r *http.Request) {
	token := r.URL.Query().Get("token")
	if token == "" {
		http.Error(w, "missing token", http.StatusUnauthorized)
		return
	}

	projectID, err := auth.ValidateWSToken(r.Context(), h.db, token)
	if err != nil {
		log.Warn().Err(err).Str("token", token).Msg("ws: invalid token")
		http.Error(w, "unauthorized", http.StatusUnauthorized)
		return
	}

	conn, err := upgrader.Upgrade(w, r, nil)
	if err != nil {
		log.Error().Err(err).Msg("ws: upgrade failed")
		return
	}
	defer conn.Close()

	log.Info().Str("project", projectID).Msg("ws: client connected")

	channel := "signals:" + projectID
	sub := h.rdb.Subscribe(context.Background(), channel)
	defer sub.Close()

	ch := sub.Channel()

	// Heartbeat ticker
	ticker := time.NewTicker(25 * time.Second)
	defer ticker.Stop()

	// Reconnect metadata sent on connect
	conn.WriteJSON(map[string]string{"type": "connected", "project": projectID})

	for {
		select {
		case msg, ok := <-ch:
			if !ok {
				log.Warn().Str("project", projectID).Msg("ws: redis channel closed, disconnecting")
				conn.WriteJSON(map[string]string{"type": "disconnected", "reason": "redis_channel_closed"})
				return
			}
			if err := conn.WriteMessage(websocket.TextMessage, []byte(msg.Payload)); err != nil {
				log.Warn().Err(err).Str("project", projectID).Msg("ws: write failed, client disconnected")
				return
			}
		case <-ticker.C:
			if err := conn.WriteMessage(websocket.PingMessage, nil); err != nil {
				log.Warn().Str("project", projectID).Msg("ws: ping failed, client disconnected")
				return
			}
		}
	}
}
