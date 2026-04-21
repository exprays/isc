.PHONY: setup dev dev-web dev-api dev-all db-start db-stop db-migrate db-seed db-deseed db-reset db-generate lint type-check test-go test-e2e test-all install sync connectors docker-up docker-logs docker-down build-all build-plugins build-connector-%

CONNECTORS = github stripe http slack pagerduty

dev:
	pnpm dev

dev-web:
	pnpm --filter web dev

dev-api:
	cd apps/api && air

db-start:
	pnpm dlx supabase start

db-stop:
	pnpm dlx supabase stop

db-migrate:
	pnpm db:migrate

db-generate:
	pnpm db:generate

lint:
	pnpm lint

type-check:
	pnpm type-check

test-go:
	cd apps/api && go test ./...

install:
	pnpm install

sync:
	go work sync

connectors: $(CONNECTORS:%=build-connector-%)

build-connector-%:
	@echo Building connector-$*...
	@if not exist "apps\connector-worker\plugins" mkdir "apps\connector-worker\plugins"
	cd apps/connector-$* && go build -o ../connector-worker/plugins/connector-$* .

# ── Lifecycle ───────────────────────────────────────────────────────────────

setup: install sync db-start db-migrate db-seed build-plugins test-e2e-install
	@echo Setup complete.

# ── Database ──────────────────────────────────────────────────────────────────

db-seed:
	pnpm --filter @isc/schema db:seed

db-deseed:
	pnpm --filter @isc/schema db:deseed

db-reset: db-deseed db-seed

# ── Testing ───────────────────────────────────────────────────────────────────

# Existing test-go is already defined (apps/api), adding a global one or keeping consistency
test-e2e-install:
	pnpm exec playwright install

test-e2e:
	pnpm exec playwright test

test-all: test-go test-e2e

# ── Infrastructure ────────────────────────────────────────────────────────────

docker-up:
	docker-compose up -d

docker-logs:
	docker-compose logs -f

docker-down:
	docker-compose down

# ── Build ─────────────────────────────────────────────────────────────────────

build-plugins: connectors

build-all: build-plugins
	pnpm --filter web build
	@if not exist "bin" mkdir "bin"
	cd apps/api && go build -o ../../bin/api .
	cd apps/signal-ingest && go build -o ../../bin/signal-ingest .
	cd apps/websocket-hub && go build -o ../../bin/websocket-hub .
	cd apps/pipeline-engine && go build -o ../../bin/pipeline-engine .
	cd apps/connector-worker && go build -o ../../bin/connector-worker .
	cd apps/cron-scheduler && go build -o ../../bin/cron-scheduler .
	cd apps/compliance-svc && go build -o ../../bin/compliance-svc .
	cd apps/cli && go build -o ../../bin/isc .
