.PHONY: dev dev-web dev-api db-start db-stop db-migrate lint test-go go-sync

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
