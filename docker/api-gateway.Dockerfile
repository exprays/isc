FROM golang:1.26-alpine AS builder

WORKDIR /app

# Copy go.work and module files
COPY go.work go.work.sum ./
COPY apps/api/go.mod apps/api/go.sum ./apps/api/
COPY packages/sdk-go/go.mod packages/sdk-go/go.sum ./packages/sdk-go/
COPY proto/gen/go/go.mod proto/gen/go/go.sum ./proto/gen/go/
COPY apps/pipeline-engine/go.mod apps/pipeline-engine/go.sum ./apps/pipeline-engine/

RUN go mod download

# Copy source
COPY . .

# Build
RUN go build -o /api-gateway ./apps/api/main.go

FROM alpine:latest
WORKDIR /
COPY --from=builder /api-gateway /api-gateway
EXPOSE 8080
ENTRYPOINT ["/api-gateway"]
