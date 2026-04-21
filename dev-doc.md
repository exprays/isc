**ISC**

**INTEGRATED SIGNAL CORE**

Internal Engineering Development Document

|             |                                                        |
|-------------|--------------------------------------------------------|
| **Version** | v0.1.0 --- DRAFT                                       |
| **Date**    | April 2026                                             |
| **Status**  | Internal --- Not for Distribution                      |
| **Stack**   | Next.js 15 · Go · Supabase · Prisma · Clerk · Razorpay |
| **Infra**   | Vercel · GCP · Railway                                 |

**Table of Contents**

**1. Product Overview**

**1.1 Vision**

ISC (Integrated Signal Core) is a real-time signal intelligence platform --- the infrastructure layer that makes every signal your system emits legible, routable, and actionable. Where traditional observability tools are metric-centric, ISC is signal-centric: a signal is a typed, routable, meaningful event with origin, shape, lifecycle, and lineage.

Positioning: \"Every distributed system already emits signals. ISC is the infrastructure that makes them intelligible --- without changing your code.\"

**1.2 The Five Products**

| **Product** | **Layer**               | **Purpose**                                                 | **Primary User**       |
|-------------|-------------------------|-------------------------------------------------------------|------------------------|
| SIGNALS     | Ingestion & Stream      | Universal signal capture, live streaming, shape inference   | Platform Engineers     |
| INTEGRATION | Connectivity Fabric     | Two-way connectors to external systems; adaptive retry      | DevOps / SRE           |
| UNITS       | Processing Primitives   | Composable pipeline builder; drag-and-drop DAG execution    | Backend Engineers      |
| LABS        | Experimentation Surface | Signal time machine, causal replay, sandbox environments    | All Engineers          |
| S1          | Hardened Prod Tier      | Dedicated cluster, compliance mode, Terraform provider, CLI | Enterprise Infra Teams |

**1.3 Core Signal Primitive**

Every object in ISC derives from a canonical Signal type. This schema is immutable at v1 and forms the contract across all five product layers:

> type Signal struct {
>
> ID string // ULID --- sortable, time-prefixed
>
> Source string // \"github.webhook\", \"stripe.event\", \"custom.sensor\"
>
> Type string // \"push\", \"payment.succeeded\", \"temp.spike\"
>
> SchemaV string // Semantic version for forward compat
>
> Payload json.RawMessage // Typed by source+type pair
>
> TraceID string // Cross-service lineage
>
> ParentID \*string // Causal parent signal
>
> Tags \[\]string // Free-form routing labels
>
> EmittedAt time.Time // When the source emitted
>
> IngestedAt time.Time // When ISC received
>
> TTL \*time.Duration // Optional auto-expiry
>
> }

**1.4 Pricing Tiers**

| **Tier** | **Price**   | **Signals / mo** | **Retention** | **Products**          | **Notes**                             |
|----------|-------------|------------------|---------------|-----------------------|---------------------------------------|
| Free     | ₹0          | 10,000           | 7 days        | Signals only          | 1 source, community support           |
| Builder  | ₹3,999/mo   | 1,000,000        | 30 days       | Signals + Integration | 5 sources, email support              |
| Scale    | ₹14,999/mo  | 10,000,000       | 90 days       | All products          | Unlimited sources, priority support   |
| S1       | ₹74,999/mo+ | Unlimited        | Up to 7 years | All + compliance      | Dedicated cluster, SLA, Terraform/CLI |

> **NOTE** Razorpay International handles billing for INR and USD. Pricing shown in INR; USD pricing is approximately 12x lower (USD 49 / 179 / 899 / 4,499).

**2. System Architecture**

**2.1 High-Level Architecture**

ISC uses a three-tier architecture with clear separation between the presentation layer (Next.js on Vercel), the API and processing layer (Go services on GCP/Railway), and the data layer (Supabase Postgres + Redis).

> ┌─────────────────────────────────────────────────────────────┐
>
> │ PRESENTATION LAYER │
>
> │ Next.js 15 App Router · Vercel │
>
> │ /app /dashboard /signals /integrations /labs │
>
> └───────────────────┬─────────────────────────────────────────┘
>
> │ HTTPS / REST
>
> ┌───────────────────▼─────────────────────────────────────────┐
>
> │ API GATEWAY LAYER │
>
> │ Go · Chi Router · GCP Cloud Run │
>
> │ /api/v1/signals /api/v1/pipelines /api/v1/connectors │
>
> └──────┬──────────┬────────────────┬───────────────┬──────────┘
>
> │ │ │ │
>
> ┌────▼──┐ ┌───▼────┐ ┌────────▼──┐ ┌────────▼────┐
>
> │Ingest │ │Pipeline│ │Connector │ │ Compliance │
>
> │Service│ │Engine │ │Worker Pool│ │ Audit Svc │
>
> └────┬──┘ └───┬────┘ └────────┬──┘ └─────────────┘
>
> │ │ │
>
> ┌──────▼──────────▼────────────────▼─────────────────────────┐
>
> │ DATA LAYER │
>
> │ Supabase Postgres Redis (Upstash) GCP Cloud Storage │
>
> └─────────────────────────────────────────────────────────────┘

**2.2 Service Decomposition**

| **Service**      | **Language** | **Deployment**      | **Responsibility**                                            |
|------------------|--------------|---------------------|---------------------------------------------------------------|
| api-gateway      | Go + Chi     | GCP Cloud Run       | Auth middleware, routing, rate limiting, request validation   |
| signal-ingest    | Go           | GCP Cloud Run       | Signal ingestion, schema inference, Supabase write, Redis pub |
| pipeline-engine  | Go           | GCP Cloud Run       | DAG traversal, unit execution, signal transformation          |
| connector-worker | Go           | Railway (autoscale) | Source/destination connectors, delivery guarantees, backoff   |
| websocket-hub    | Go           | Railway             | Real-time signal streaming over WebSocket to dashboard        |
| compliance-svc   | Go           | GCP Cloud Run (S1)  | PII stripping, CMEK encryption, audit log, hash chaining      |
| web              | Next.js 15   | Vercel              | Dashboard, marketing, docs, all user-facing UI                |

**2.3 Monorepo Structure**

ISC is a Turborepo monorepo. All services, packages, and apps live in one repository with shared tooling, types, and CI.

> isc/
>
> ├── apps/
>
> │ ├── web/ \# Next.js 15 --- Vercel
>
> │ ├── api/ \# Go Chi gateway --- Cloud Run
>
> │ ├── signal-ingest/ \# Go --- Cloud Run
>
> │ ├── pipeline-engine/ \# Go --- Cloud Run
>
> │ ├── connector-worker/ \# Go --- Railway
>
> │ ├── websocket-hub/ \# Go --- Railway
>
> │ └── compliance-svc/ \# Go --- Cloud Run (S1 only)
>
> ├── packages/
>
> │ ├── schema/ \# Shared Prisma schema + generated types
>
> │ ├── sdk-go/ \# ISC Go SDK (signal emit, pipeline trigger)
>
> │ ├── sdk-ts/ \# ISC TypeScript SDK
>
> │ ├── ui/ \# Shared component library (ISC design system)
>
> │ ├── config/ \# Shared ESLint, TS, Tailwind configs
>
> │ └── env/ \# Typed env validation (T3 env)
>
> ├── infra/
>
> │ ├── terraform/ \# GCP modules
>
> │ └── railway/ \# Railway service configs
>
> ├── turbo.json
>
> └── pnpm-workspace.yaml

**3. Database Design**

**3.1 Technology Choices**

| **Store**      | **Technology**                 | **Purpose**                                                         |
|----------------|--------------------------------|---------------------------------------------------------------------|
| Primary DB     | Supabase Postgres (Prisma ORM) | All structured data: orgs, signals, pipelines, connectors, billing  |
| Cache / PubSub | Upstash Redis                  | Signal fan-out to WebSocket hub, rate limit counters, dedup windows |
| Object Storage | GCP Cloud Storage              | Lab snapshots, pipeline export bundles, audit log archives          |
| Secrets        | GCP Secret Manager             | Connector credentials, API keys, CMEK keys (S1)                     |

**3.2 Prisma Schema**

**Core Identity Tables**

> model Organization {
>
> id String @id @default(cuid())
>
> name String
>
> slug String @unique
>
> plan Plan @default(FREE)
>
> createdAt DateTime @default(now())
>
> members Member\[\]
>
> projects Project\[\]
>
> subscription Subscription?
>
> }
>
> model Member {
>
> id String @id @default(cuid())
>
> userId String // Clerk user ID
>
> role Role @default(VIEWER)
>
> org Organization @relation(fields: \[orgId\], references: \[id\])
>
> orgId String
>
> @@unique(\[userId, orgId\])
>
> }
>
> model Project {
>
> id String @id @default(cuid())
>
> name String
>
> ingestKey String @unique @default(cuid()) // public ingest token
>
> org Organization @relation(fields: \[orgId\], references: \[id\])
>
> orgId String
>
> signals Signal\[\]
>
> pipelines Pipeline\[\]
>
> sources Source\[\]
>
> }

**Signals Table**

> model Signal {
>
> id String @id // ULID
>
> source String
>
> type String
>
> schemaV String @default(\"1.0.0\")
>
> payload Json
>
> traceId String
>
> parentId String?
>
> tags String\[\]
>
> emittedAt DateTime
>
> ingestedAt DateTime @default(now())
>
> ttl DateTime?
>
> project Project @relation(fields: \[projectId\], references: \[id\])
>
> projectId String
>
> @@index(\[projectId, ingestedAt(sort: Desc)\])
>
> @@index(\[traceId\])
>
> @@index(\[parentId\])
>
> @@index(\[source, type\])
>
> }

**Pipeline & Units Tables**

> model Pipeline {
>
> id String @id @default(cuid())
>
> name String
>
> graph Json // DAG: { nodes: UnitNode\[\], edges: Edge\[\] }
>
> version Int @default(1)
>
> status PipelineStatus @default(DRAFT)
>
> project Project @relation(fields: \[projectId\], references: \[id\])
>
> projectId String
>
> commits PipelineCommit\[\]
>
> }
>
> model PipelineCommit {
>
> id String @id @default(cuid())
>
> version Int
>
> diff Json // JSON patch from previous version
>
> message String?
>
> authorId String
>
> pipeline Pipeline @relation(fields: \[pipelineId\], references: \[id\])
>
> pipelineId String
>
> createdAt DateTime @default(now())
>
> }

**Connectors Table**

> model Connector {
>
> id String @id @default(cuid())
>
> name String
>
> kind ConnectorKind // SOURCE \| DESTINATION
>
> type String // \"github\", \"stripe\", \"slack\", \"http\"
>
> config Json // Non-sensitive config (URLs, topics, etc.)
>
> secretRef String? // GCP Secret Manager ref for credentials
>
> healthStatus HealthStatus @default(UNKNOWN)
>
> lastChecked DateTime?
>
> project Project @relation(fields: \[projectId\], references: \[id\])
>
> projectId String
>
> }

**Billing Tables**

> model Subscription {
>
> id String @id @default(cuid())
>
> razorpaySubId String @unique // Razorpay subscription ID
>
> razorpayPlanId String
>
> status SubStatus @default(ACTIVE)
>
> currentPeriodEnd DateTime
>
> org Organization @relation(fields: \[orgId\], references: \[id\])
>
> orgId String @unique
>
> }
>
> model UsageRecord {
>
> id String @id @default(cuid())
>
> orgId String
>
> metric String // \"signals_ingested\", \"connectors_active\"
>
> value BigInt
>
> period String // \"2026-04\"
>
> @@unique(\[orgId, metric, period\])
>
> }

**Labs & Audit Tables**

> model LabSession {
>
> id String @id @default(cuid())
>
> name String
>
> snapshotUrl String // GCP Cloud Storage URL
>
> shareToken String? @unique
>
> orgId String
>
> createdAt DateTime @default(now())
>
> }
>
> model AuditLog {
>
> id String @id @default(cuid()) // append-only
>
> orgId String
>
> userId String
>
> action String // \"signal.view\", \"pipeline.deploy\", \"connector.create\"
>
> resource String
>
> meta Json
>
> prevHash String // hash chaining for tamper-evidence
>
> hash String
>
> createdAt DateTime @default(now())
>
> }
>
> **NOTE** Supabase Row Level Security (RLS) is enabled on all tables. Policies enforce org-level isolation. The Go API connects via the service role key for writes and the anon key (with JWT) is never used directly from the API layer.

**4. Authentication & Authorization**

**4.1 Auth Provider --- Clerk**

Clerk handles all identity: sign-up, sign-in, social OAuth (GitHub, Google), MFA, organization management, and JWT issuance. ISC uses Clerk Organizations as the multi-tenancy unit --- one Clerk org maps to one ISC Organization.

| **Concern**        | **Owner**    | **Detail**                                          |
|--------------------|--------------|-----------------------------------------------------|
| Sign-up / Sign-in  | Clerk        | Email+password, GitHub OAuth, Google OAuth          |
| MFA / 2FA          | Clerk        | TOTP via Clerk dashboard; enforced for S1 tier      |
| JWT Issuance       | Clerk        | Short-lived JWTs signed with Clerk JWKS             |
| Org Management     | Clerk        | Org creation, invitations, roles (admin/member)     |
| Session Management | Clerk        | Cookie-based sessions via Clerk middleware          |
| API Key Auth       | ISC (custom) | Project-scoped API keys for SDK and ingest endpoint |

**4.2 Auth Flow**

**Dashboard (Next.js)**

1.  User signs in via Clerk-hosted UI or embedded Clerk components.

2.  Clerk sets a session cookie and issues a JWT containing userId, orgId, orgRole.

3.  Next.js middleware (clerkMiddleware) validates the JWT on every request using the Clerk SDK.

4.  Server components and API routes access auth context via auth() from @clerk/nextjs/server.

**Go API (Service-to-service)**

5.  Frontend calls Go API with the Clerk JWT in Authorization: Bearer \<token\>.

6.  Go middleware fetches Clerk JWKS (cached with 1h TTL) and validates the JWT.

7.  Claims (userId, orgId, orgRole) are injected into the request context.

8.  Downstream handlers read from context --- no repeated JWT parsing.

> // Go JWT middleware (simplified)
>
> func ClerkJWTMiddleware(jwksURL string) func(http.Handler) http.Handler {
>
> keySet, \_ := jwk.Fetch(context.Background(), jwksURL)
>
> return func(next http.Handler) http.Handler {
>
> return http.HandlerFunc(func(w http.ResponseWriter, r \*http.Request) {
>
> token := extractBearer(r)
>
> claims, err := verifyJWT(token, keySet)
>
> if err != nil { http.Error(w, \"Unauthorized\", 401); return }
>
> ctx := context.WithValue(r.Context(), claimsKey, claims)
>
> next.ServeHTTP(w, r.WithContext(ctx))
>
> })
>
> }
>
> }

**4.3 RBAC Model**

| **Role**  | **Signals** | **Pipelines** | **Connectors** | **Billing** | **Members**   | **S1 / Audit** |
|-----------|-------------|---------------|----------------|-------------|---------------|----------------|
| Owner     | Full        | Full          | Full           | Full        | Full          | Full           |
| Admin     | Full        | Full          | Full           | Read        | Invite/Remove | Read           |
| Developer | Full        | Full          | Read           | None        | None          | None           |
| Viewer    | Read        | Read          | None           | None        | None          | None           |

**4.4 API Key Authentication (Ingest)**

Signal ingestion uses project-scoped API keys, not Clerk JWTs. This allows SDKs, curl, and hardware to send signals without browser auth.

> // Ingest endpoint --- no JWT required, only API key
>
> POST https://ingest.isc.dev/v1/signals
>
> Headers:
>
> X-ISC-Project-Key: isc_proj_xxxxxxxxxxxxxxxx
>
> Content-Type: application/json
>
> // API keys are stored as bcrypt hashes in Postgres
>
> // The raw key is shown only once at creation time

**5. Billing Design --- Razorpay International**

**5.1 Architecture**

ISC uses Razorpay Subscriptions for recurring billing. Razorpay handles the payment cycle; ISC listens to webhooks to update subscription state in Supabase.

| **Component** | **Detail**                                                                                   |
|---------------|----------------------------------------------------------------------------------------------|
| Plans         | Created in Razorpay dashboard --- one plan per tier per currency (INR/USD)                   |
| Subscriptions | Created via Razorpay API on org upgrade; linked to razorpaySubId in DB                       |
| Checkout      | Razorpay Checkout embedded in Next.js upgrade flow                                           |
| Webhooks      | Razorpay POSTs events to /api/webhooks/razorpay; signature verified via HMAC-SHA256          |
| Usage         | Usage counters stored in UsageRecord; synced to Razorpay addons for metered billing (Scale+) |
| Portal        | Custom billing portal in ISC dashboard (Razorpay does not provide hosted portal)             |

**5.2 Subscription Lifecycle**

> 1\. User clicks \"Upgrade\" in dashboard
>
> 2\. Next.js calls POST /api/billing/create-subscription { planId, orgId }
>
> 3\. Go API creates Razorpay subscription → returns subscription_id + short_url
>
> 4\. Frontend opens Razorpay Checkout with subscription_id
>
> 5\. User completes payment → Razorpay fires subscription.activated webhook
>
> 6\. Go webhook handler verifies HMAC, upserts Subscription row, updates org.plan
>
> 7\. Dashboard re-fetches org → plan gates unlock

**5.3 Webhook Handler (Go)**

> func HandleRazorpayWebhook(w http.ResponseWriter, r \*http.Request) {
>
> body, \_ := io.ReadAll(r.Body)
>
> sig := r.Header.Get(\"X-Razorpay-Signature\")
>
> if !verifyHMAC(body, sig, os.Getenv(\"RAZORPAY_WEBHOOK_SECRET\")) {
>
> http.Error(w, \"Invalid signature\", 400); return
>
> }
>
> var event razorpay.WebhookEvent
>
> json.Unmarshal(body, &event)
>
> switch event.Event {
>
> case \"subscription.activated\": handleActivated(event)
>
> case \"subscription.cancelled\": handleCancelled(event)
>
> case \"payment.failed\": handlePaymentFailed(event)
>
> case \"invoice.paid\": handleInvoicePaid(event)
>
> }
>
> w.WriteHeader(200)
>
> }

**5.4 Plan Gate Enforcement**

Plan gates are enforced in the Go API middleware, not in the frontend. Frontend feature flags are for UX only.

> func PlanGate(requiredPlan Plan) func(http.Handler) http.Handler {
>
> return func(next http.Handler) http.Handler {
>
> return http.HandlerFunc(func(w http.ResponseWriter, r \*http.Request) {
>
> org := orgFromCtx(r.Context())
>
> if !org.Plan.Satisfies(requiredPlan) {
>
> render.JSON(w, r, ErrUpgradeRequired)
>
> return
>
> }
>
> next.ServeHTTP(w, r)
>
> })
>
> }
>
> }

**6. API Design --- Go Chi REST**

**6.1 Base URLs**

| **Environment** | **API Base URL**               | **Ingest URL**                    |
|-----------------|--------------------------------|-----------------------------------|
| Production      | https://api.isc.dev/v1         | https://ingest.isc.dev/v1         |
| Staging         | https://api.staging.isc.dev/v1 | https://ingest.staging.isc.dev/v1 |
| Local           | http://localhost:8080/v1       | http://localhost:8081/v1          |

**6.2 Router Structure**

> r := chi.NewRouter()
>
> r.Use(middleware.Logger, middleware.Recoverer, RateLimiter, ClerkJWT)
>
> r.Route(\"/v1\", func(r chi.Router) {
>
> r.Route(\"/orgs/{orgId}\", func(r chi.Router) {
>
> r.Use(OrgCtx, PlanGate(FREE))
>
> r.Route(\"/projects/{projectId}\", func(r chi.Router) {
>
> r.Get(\"/signals\", signals.List)
>
> r.Get(\"/signals/{id}\", signals.Get)
>
> r.Get(\"/signals/{id}/trace\",signals.Trace)
>
> r.Post(\"/pipelines\", pipelines.Create)
>
> r.Get(\"/pipelines\", pipelines.List)
>
> r.Put(\"/pipelines/{id}\", pipelines.Update)
>
> r.Post(\"/pipelines/{id}/deploy\", pipelines.Deploy)
>
> r.Get(\"/connectors\", connectors.List)
>
> r.Post(\"/connectors\", connectors.Create)
>
> r.Delete(\"/connectors/{id}\",connectors.Delete)
>
> r.Get(\"/labs/sessions\", labs.ListSessions)
>
> r.Post(\"/labs/replay\", labs.Replay)
>
> })
>
> })
>
> r.Post(\"/billing/create-subscription\", billing.CreateSub)
>
> r.Post(\"/webhooks/razorpay\", billing.RazorpayWebhook)
>
> })

**6.3 Key Endpoints**

| **Method** | **Path**                                         | **Auth**    | **Description**                     |
|------------|--------------------------------------------------|-------------|-------------------------------------|
| POST       | /v1/signals                                      | API Key     | Ingest a signal (SDK or webhook)    |
| GET        | /v1/orgs/:id/projects/:pid/signals               | JWT         | List signals with filter/pagination |
| GET        | /v1/orgs/:id/projects/:pid/signals/:sid/trace    | JWT         | Full causal trace tree              |
| POST       | /v1/orgs/:id/projects/:pid/pipelines             | JWT (Dev+)  | Create pipeline                     |
| POST       | /v1/orgs/:id/projects/:pid/pipelines/:pid/deploy | JWT (Dev+)  | Deploy pipeline version             |
| POST       | /v1/orgs/:id/projects/:pid/labs/replay           | JWT (Dev+)  | Replay signals through pipeline     |
| GET        | /v1/orgs/:id/projects/:pid/signals/stream        | JWT + WS    | WebSocket live stream               |
| POST       | /v1/billing/create-subscription                  | JWT (Owner) | Initiate Razorpay subscription      |
| POST       | /v1/webhooks/razorpay                            | HMAC        | Receive Razorpay events             |

**6.4 Standard Response Envelope**

> {
>
> \"ok\": true,
>
> \"data\": { \... },
>
> \"meta\": { \"page\": 1, \"total\": 1240, \"limit\": 50 },
>
> \"error\": null
>
> }
>
> // Error shape
>
> {
>
> \"ok\": false,
>
> \"data\": null,
>
> \"error\": { \"code\": \"PLAN_GATE\", \"message\": \"Upgrade to Scale to access pipelines\" }
>
> }

**7. Frontend Design --- Next.js 15**

**7.1 App Router Structure**

> apps/web/
>
> ├── app/
>
> │ ├── (marketing)/ \# Public pages (/, /pricing, /docs)
>
> │ │ ├── page.tsx \# Landing
>
> │ │ ├── pricing/page.tsx
>
> │ │ └── layout.tsx
>
> │ ├── (auth)/ \# Clerk-managed auth routes
>
> │ │ ├── sign-in/\[\[\...sign-in\]\]/page.tsx
>
> │ │ └── sign-up/\[\[\...sign-up\]\]/page.tsx
>
> │ └── (dashboard)/ \# Protected --- requires Clerk session
>
> │ ├── layout.tsx \# Sidebar + topbar shell
>
> │ ├── \[orgSlug\]/
>
> │ │ ├── \[projectId\]/
>
> │ │ │ ├── signals/ \# SIGNALS product
>
> │ │ │ ├── integrations/ \# INTEGRATION product
>
> │ │ │ ├── units/ \# UNITS product (pipeline builder)
>
> │ │ │ ├── labs/ \# LABS product
>
> │ │ │ └── settings/
>
> │ │ └── settings/ \# Org-level settings + billing
>
> ├── components/
>
> │ ├── ui/ \# ISC design system components
>
> │ ├── signals/ \# Signal stream, inspector, timeline
>
> │ ├── pipeline/ \# React Flow canvas + unit nodes
>
> │ └── billing/ \# Upgrade modal, usage meters
>
> ├── lib/
>
> │ ├── api.ts \# Typed fetch wrapper for Go API
>
> │ ├── ws.ts \# WebSocket client for signal stream
>
> │ └── plans.ts \# Plan gate helpers
>
> └── middleware.ts \# Clerk auth middleware

**7.2 ISC Design System**

| **Token**         | **Value**     | **Usage**                                                                         |
|-------------------|---------------|-----------------------------------------------------------------------------------|
| \--isc-sage       | \#B8C97A      | Primary brand, borders, accents                                                   |
| \--isc-dark-sage  | \#2D4A10      | Headers, strong text                                                              |
| \--isc-near-black | \#1A1F0E      | Body text                                                                         |
| \--isc-canvas     | \#EFF4E4      | Dashboard background                                                              |
| \--isc-surface    | \#FFFFFF      | Cards, panels                                                                     |
| \--isc-alert      | \#FF4D1C      | Error states, critical signals                                                    |
| Font: Display     | IBM Plex Mono | Headings, labels, data values                                                     |
| Font: Body        | Inter         | Prose, descriptions (exception to avoid-Inter rule --- fits industrial aesthetic) |

**7.3 Key UI Patterns**

**Signal Stream (SIGNALS product)**

- Virtualized infinite list (react-virtual) --- no pagination, signals scroll in real-time

- Each row: timestamp (mono), source badge, type badge, payload preview (truncated JSON)

- Click to expand → Signal Inspector panel (slide-in from right)

- Inspector shows: full payload, headers, timing, lineage tree (D3 tree viz), replay button

**Pipeline Builder (UNITS product)**

- React Flow canvas with custom ISC-styled nodes per unit type (Filter, Transform, Enrich\...)

- Left sidebar: unit palette, drag units onto canvas

- Right sidebar: unit config panel, contextual to selected node

- Toolbar: deploy button, version history drawer, shadow-mode toggle

- Live signal flow visualization: signals animate through edges when pipeline is active

**Connector Health Map (INTEGRATION product)**

- D3 force-directed graph --- nodes are sources/destinations, edges show signal flow

- Edge color encodes latency (green \< 100ms → yellow → red \> 1s)

- Node pulse animation on active signal delivery

- Click any node → connector detail panel (error rate, recent deliveries, edit config)

**8. Infrastructure**

**8.1 Deployment Matrix**

| **Service**      | **Platform**  | **Scale**          | **Notes**                                           |
|------------------|---------------|--------------------|-----------------------------------------------------|
| web (Next.js)    | Vercel        | Auto               | Edge middleware for Clerk; ISR for marketing pages  |
| api-gateway      | GCP Cloud Run | 0 → 10 instances   | Min instances = 2 in prod to avoid cold starts      |
| signal-ingest    | GCP Cloud Run | 0 → 50 instances   | High concurrency; dedicated ingest URL              |
| pipeline-engine  | GCP Cloud Run | 0 → 20 instances   | CPU-bound DAG traversal; 2 vCPU per instance        |
| connector-worker | Railway       | Auto (worker pool) | Railway for cost efficiency; horizontal scaling     |
| websocket-hub    | Railway       | 2 fixed            | Persistent connections; sticky sessions via Railway |
| compliance-svc   | GCP Cloud Run | 0 → 5 (S1 only)    | Deployed per S1 org namespace                       |

**8.2 GCP Terraform Modules**

> infra/terraform/
>
> ├── modules/
>
> │ ├── cloud-run/ \# Service deployment, autoscaling, env vars
>
> │ ├── cloud-sql/ \# (Standby --- Supabase is primary)
>
> │ ├── secret-manager/ \# Connector credential storage
>
> │ ├── cloud-storage/ \# Lab snapshot and audit log buckets
>
> │ ├── vpc/ \# Private VPC for service communication
>
> │ └── iam/ \# Service account roles
>
> ├── envs/
>
> │ ├── prod/main.tf
>
> │ └── staging/main.tf
>
> └── variables.tf

**8.3 Environment Variables**

| **Variable**            | **Service**       | **Description**                                            |
|-------------------------|-------------------|------------------------------------------------------------|
| CLERK_SECRET_KEY        | web, api          | Clerk server-side secret                                   |
| CLERK_PUBLISHABLE_KEY   | web               | Clerk client-side key                                      |
| CLERK_JWKS_URL          | api               | Clerk JWKS endpoint for JWT verification                   |
| DATABASE_URL            | api, all Go       | Supabase Postgres connection string (pooled via pgBouncer) |
| DIRECT_URL              | schema migrations | Supabase direct connection (Prisma migrate)                |
| SUPABASE_SERVICE_KEY    | api               | Supabase service role key for RLS bypass                   |
| REDIS_URL               | ingest, ws-hub    | Upstash Redis connection URL                               |
| RAZORPAY_KEY_ID         | api, web          | Razorpay API key                                           |
| RAZORPAY_KEY_SECRET     | api               | Razorpay API secret                                        |
| RAZORPAY_WEBHOOK_SECRET | api               | Webhook HMAC verification secret                           |
| GCP_PROJECT_ID          | api, Go services  | GCP project for Secret Manager, Storage                    |
| ISC_INGEST_SECRET       | ingest            | Internal secret for ingest service auth                    |

> **NOTE** All secrets are injected via GCP Secret Manager in production (never in .env files committed to git). The packages/env package uses T3 Env (zod) to validate and type all environment variables at startup.

**9. Phased Development Plan**

**Phase 0 --- Foundation (Weeks 1--6)**

**FOUNDATION**

Goal: Monorepo scaffold, signal schema, auth, database, CI/CD pipeline. All subsequent phases build on this.

| **Week** | **Deliverable**                                                                                       |
|----------|-------------------------------------------------------------------------------------------------------|
| 1        | Turborepo monorepo init; pnpm workspaces; Turbo pipeline config; shared ESLint/TS/Tailwind            |
| 2        | Supabase project; Prisma schema (orgs, members, projects, signals); Clerk integration; env validation |
| 3        | Next.js 15 shell: Clerk middleware, org switcher, project selector, ISC design system tokens          |
| 4        | Go Chi API gateway: Clerk JWT middleware, RBAC middleware, response envelope, error handling          |
| 5        | GCP Cloud Run deploy for API; Vercel deploy for web; Railway setup; GitHub Actions CI                 |
| 6        | Internal alpha: team can sign up, create org, create project, view empty dashboard                    |

**Phase 1 --- SIGNALS (Weeks 7--14)**

**SIGNALS PRODUCT**

Goal: Live signal ingestion, real-time streaming, and inspector UI. This is the wedge product.

| **Week** | **Deliverable**                                                                               |
|----------|-----------------------------------------------------------------------------------------------|
| 7        | Signal ingest service: API key auth, signal validation, Supabase write, Redis pub/sub         |
| 8        | Shape inference engine: schema learning after 3+ identical source+type pairs, drift detection |
| 9        | WebSocket hub: Redis subscribe, fan-out to connected browser sessions, heartbeat              |
| 10       | Signal stream UI: virtualized live list, source/type/tag filters, real-time updates           |
| 11       | Signal inspector: full payload viewer, timing metadata, raw headers panel                     |
| 12       | Lineage tree: causal trace via traceId/parentId, D3 tree visualization                        |
| 13       | Signal timeline: horizontal time-scrub view, zoom controls, bulk filter                       |
| 14       | SDK release: isc-go v0.1 and isc-ts v0.1; ingest docs; public beta of SIGNALS                 |

**Phase 2 --- INTEGRATION (Weeks 15--22)**

**INTEGRATION PRODUCT**

Goal: Two-way connector framework. Signals come in from external systems; processed signals go out to destinations.

| **Week** | **Deliverable**                                                                             |
|----------|---------------------------------------------------------------------------------------------|
| 15       | Connector plugin interface in Go; connector registry; credential vault (GCP Secret Manager) |
| 16       | Source connectors: GitHub webhook, Stripe event, generic HTTP                               |
| 17       | Source connectors: PagerDuty, AWS EventBridge, MQTT                                         |
| 18       | Destination connectors: Slack, HTTP webhook, PagerDuty                                      |
| 19       | Delivery guarantees: at-least-once, dead-letter queue, exponential backoff                  |
| 20       | Adaptive retry intelligence: availability pattern learning, pre-buffering                   |
| 21       | Connector health map UI: D3 force graph, latency encoding, error rates                      |
| 22       | Connector detail panel, event log, edit config; INTEGRATION public release                  |

**Phase 3 --- UNITS (Weeks 23--34)**

**UNITS PRODUCT**

Goal: Composable pipeline processing layer. ISC becomes a platform with the pipeline builder.

| **Week** | **Deliverable**                                                                                   |
|----------|---------------------------------------------------------------------------------------------------|
| 23--24   | Pipeline DAG engine in Go: node interface, edge routing, execution context, error propagation     |
| 25       | Unit implementations: Filter (CEL expressions), Transform (JSONata), Branch (conditional routing) |
| 26       | Unit implementations: Enrich (HTTP lookup), Aggregate (tumbling/sliding windows), Dedupe          |
| 27       | Unit implementations: Delay (buffer + schedule), Rate Limit, Log (signal recording)               |
| 28--29   | React Flow pipeline builder: custom ISC node types, edge animations, snap-to-grid                 |
| 30       | Unit config sidebar: per-unit configuration forms, expression editors with syntax highlighting    |
| 31       | Pipeline versioning: commit history, JSON patch diffs, rollback UI                                |
| 32       | Shadow mode: replay last N signals through new pipeline version before deployment                 |
| 33       | Unit marketplace scaffold: unit packaging format, version pinning, install flow                   |
| 34       | Pipeline deploy + live signal flow animation; UNITS public release                                |

**Phase 4 --- LABS (Weeks 35--44)**

**LABS PRODUCT**

Goal: Experimentation and debugging surface. The trust-building product for incident RCA.

| **Week** | **Deliverable**                                                                                  |
|----------|--------------------------------------------------------------------------------------------------|
| 35--36   | Signal time machine: GCP Storage snapshots, time-scrub API, playback controls                    |
| 37       | Pipeline sandbox: fork any production pipeline into isolated Lab session                         |
| 38       | Chaos injection: signal corruption, artificial delay, drop rate --- for resilience testing       |
| 39       | Causal replay: reconstruct full causal tree from a target signal backward through parentId chain |
| 40       | Causal tree UI: waterfall timing visualization, contributing signals highlighted                 |
| 41       | Diff view: side-by-side pipeline version comparison with signal output diffs                     |
| 42       | Assertion engine: ISC assertion DSL, continuous validation against live traffic                  |
| 43       | Shareable Lab sessions: generate public URL, snapshot embedding, team replay                     |
| 44       | Lab session management UI, session history, cleanup policy; LABS public release                  |

**Phase 5 --- S1 (Weeks 45--54)**

**S1 ENTERPRISE TIER**

Goal: Hardened production tier. Compliance, dedicated infrastructure, developer ergonomics.

| **Week** | **Deliverable**                                                                                          |
|----------|----------------------------------------------------------------------------------------------------------|
| 45--46   | S1 provisioning: dedicated GCP namespace per org, isolated Cloud Run services, separate Supabase project |
| 47       | Signal compliance mode: PII field rules, automatic redaction at ingest, field-level audit                |
| 48       | CMEK encryption: GCP KMS integration, customer-managed key rotation, encrypted payload storage           |
| 49       | Immutable audit log: append-only table, SHA-256 hash chaining, tamper-evidence verification              |
| 50       | SLA dashboard: real-time ISC uptime, latency P50/P99, signal delivery SLA tracking                       |
| 51       | Terraform provider: isc_pipeline, isc_source, isc_destination, isc_project resources                     |
| 52       | CLI: isc signals tail, isc pipeline deploy/rollback, isc labs replay, isc connector list                 |
| 53       | S1 onboarding flow: dedicated cluster setup wizard, compliance checklist, key ceremony                   |
| 54       | S1 GA; Razorpay S1 plan activation; enterprise sales enablement docs                                     |

**10. Security**

**10.1 Security Layers**

| **Layer**      | **Mechanism**                                                                      |
|----------------|------------------------------------------------------------------------------------|
| Transport      | TLS 1.3 everywhere; HSTS on all domains; certificate managed by Vercel + GCP       |
| Authentication | Clerk JWTs (RS256); short TTL (1h); JWKS rotation supported                        |
| Authorization  | RBAC enforced in Go middleware; plan gates enforced server-side                    |
| Data isolation | Supabase RLS: every query scoped to org via row policy                             |
| Ingest auth    | API keys stored as bcrypt hashes; rate limited per key                             |
| Secrets        | GCP Secret Manager; never in env files; rotatable without downtime                 |
| Webhooks       | HMAC-SHA256 signature verification for all inbound webhooks (Razorpay, connectors) |
| S1 Compliance  | PII redaction at ingest, CMEK, hash-chained audit log                              |

**10.2 Rate Limiting**

Rate limiting is applied at the API gateway layer using a sliding window counter in Redis (Upstash):

| **Endpoint**           | **Limit**                  | **Window**       |
|------------------------|----------------------------|------------------|
| POST /signals (ingest) | 10,000 req/min per API key | 1 minute sliding |
| GET /signals (list)    | 100 req/min per user       | 1 minute sliding |
| POST /pipelines/deploy | 10 req/min per org         | 1 minute sliding |
| POST /labs/replay      | 20 req/min per org         | 1 minute sliding |
| POST /billing/\*       | 5 req/min per user         | 1 minute sliding |

**11. Observability**

**11.1 Stack**

| **Concern**         | **Tool**                          | **Notes**                                                    |
|---------------------|-----------------------------------|--------------------------------------------------------------|
| Structured Logging  | zerolog (Go) + Vercel Log Drains  | JSON logs, trace_id correlation                              |
| Distributed Tracing | GCP Cloud Trace                   | Auto-instrumented via otelhttp in Go                         |
| Metrics             | Prometheus + GCP Cloud Monitoring | Custom metrics: signals_ingested_total, pipeline_latency_p99 |
| Error Tracking      | Sentry                            | Both Next.js and Go services; source maps for web            |
| Uptime Monitoring   | BetterStack                       | External checks on ingest, api, ws-hub endpoints             |
| Dashboard           | Grafana Cloud                     | Pre-built ISC operational dashboard                          |

**11.2 Key Metrics to Track**

- signals_ingested_total --- counter per project, source, type

- signal_ingest_latency_ms --- histogram (P50, P95, P99)

- pipeline_execution_duration_ms --- per pipeline ID

- connector_delivery_attempts_total --- per connector, status (success/retry/dlq)

- websocket_connections_active --- gauge per hub instance

- billing_mrr --- derived from active subscriptions in Supabase

**12. CI/CD Pipeline**

**12.1 GitHub Actions Workflow**

> on: \[push, pull_request\]
>
> jobs:
>
> lint-typecheck:
>
> runs-on: ubuntu-latest
>
> steps:
>
> \- uses: actions/checkout@v4
>
> \- uses: pnpm/action-setup@v3
>
> \- run: pnpm install \--frozen-lockfile
>
> \- run: pnpm turbo lint type-check
>
> go-test:
>
> runs-on: ubuntu-latest
>
> steps:
>
> \- uses: actions/checkout@v4
>
> \- uses: actions/setup-go@v5
>
> \- run: go test ./\... in each Go service
>
> db-migrate:
>
> if: github.ref == refs/heads/main
>
> runs-on: ubuntu-latest
>
> steps:
>
> \- run: pnpm prisma migrate deploy
>
> deploy-web:
>
> needs: \[lint-typecheck\]
>
> uses: Vercel GitHub integration (automatic)
>
> deploy-api:
>
> needs: \[go-test, db-migrate\]
>
> if: github.ref == refs/heads/main
>
> runs-on: ubuntu-latest
>
> steps:
>
> \- run: gcloud run deploy api-gateway \--image \...

**12.2 Branch Strategy**

| **Branch** | **Purpose**             | **Deploys To**                                 |
|------------|-------------------------|------------------------------------------------|
| main       | Production-ready code   | Vercel prod + GCP prod + Railway prod          |
| staging    | Pre-release integration | Vercel preview + GCP staging + Railway staging |
| feature/\* | Feature development     | Vercel preview (auto-deploy per PR)            |
| fix/\*     | Bug fixes               | Vercel preview (auto-deploy per PR)            |

**13. Open Questions & Decisions**

| **\#** | **Question**                                                                                  | **Options**                                                          | **Status**          |
|--------|-----------------------------------------------------------------------------------------------|----------------------------------------------------------------------|---------------------|
| 1      | Signal storage at scale --- Supabase Postgres with time-series indexing vs adding TimescaleDB | Supabase native \| TimescaleDB extension \| ClickHouse for analytics | OPEN                |
| 2      | Internal message queue --- Redis pub/sub vs Kafka (Streamline) for high-throughput ingest     | Upstash Redis \| Streamline Kafka \| GCP Pub/Sub                     | OPEN                |
| 3      | Unit marketplace monetization --- rev share model and payment flow for paid units             | 20% platform cut \| flat listing fee \| free forever                 | OPEN                |
| 4      | Multi-region for S1 --- GCP multi-region Cloud Run vs single region with CDN                  | Single region (simpler) \| Multi-region (latency SLA)                | DEFERRED to Phase 5 |
| 5      | CLI distribution --- binary download vs npm package vs brew tap                               | GitHub Releases binary \| npm \| brew                                | DEFERRED to Phase 5 |

**14. Appendix**

**14.1 Tech Stack Summary**

| **Layer**       | **Technology**               | **Version**  |
|-----------------|------------------------------|--------------|
| Frontend        | Next.js + React              | 15.x / 19.x  |
| Styling         | Tailwind CSS                 | 4.x          |
| Auth            | Clerk                        | Latest       |
| Backend         | Go + Chi router              | 1.22+ / v5.x |
| Database        | Supabase (Postgres)          | Postgres 15  |
| ORM             | Prisma                       | 5.x          |
| Cache / PubSub  | Upstash Redis                | Latest       |
| Billing         | Razorpay International       | v2 API       |
| Frontend deploy | Vercel                       | \-           |
| Backend deploy  | GCP Cloud Run                | \-           |
| Worker deploy   | Railway                      | \-           |
| IaC             | Terraform                    | 1.7+         |
| Monorepo        | Turborepo + pnpm             | 2.x / 9.x    |
| Observability   | Sentry + Grafana + GCP Trace | \-           |

**14.2 Key External Services**

| **Service** | **URL**          | **Purpose**                               |
|-------------|------------------|-------------------------------------------|
| Supabase    | supabase.com     | Postgres database + RLS                   |
| Clerk       | clerk.com        | Authentication + org management           |
| Razorpay    | razorpay.com     | Billing + subscriptions                   |
| Upstash     | upstash.com      | Serverless Redis                          |
| Vercel      | vercel.com       | Next.js hosting                           |
| Railway     | railway.app      | Go worker hosting                         |
| GCP         | cloud.google.com | Cloud Run, Secret Manager, Storage, Trace |
| Sentry      | sentry.io        | Error tracking                            |
| BetterStack | betterstack.com  | Uptime monitoring                         |

ISC --- Integrated Signal Core · Internal Engineering Document · v0.1.0

*Confidential --- Not for External Distribution*
