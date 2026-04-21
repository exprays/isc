import * as dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, "../../../.env.local") });
import { PrismaClient, Plan, Role, PipelineStatus, ConnectorKind } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🌱 Seeding ISC test data...");

  // Org
  const org = await prisma.organization.upsert({
    where:  { slug: "seed-org" },
    update: {},
    create: {
      name: "Seed Organisation",
      slug: "seed-org",
      plan: Plan.SCALE,
    },
  });
  console.log(`✓ Org: ${org.slug}`);

  // Project
  const project = await prisma.project.upsert({
    where:  { ingestKey: "seed-ingest-key-00000000" },
    update: {},
    create: {
      name:      "seed-project",
      ingestKey: "seed-ingest-key-00000000",
      orgId:     org.id,
    },
  });
  console.log(`✓ Project: ${project.name} (key: ${project.ingestKey})`);

  // Signals
  const sources = ["github.webhook", "stripe.event", "custom.sensor"];
  const types   = ["push", "payment.succeeded", "temp.spike"];
  const signals = [];

  for (let i = 0; i < 50; i++) {
    const src = sources[i % 3]!;
    const typ = types[i % 3]!;
    const id  = `01SEED${String(i).padStart(20, "0")}`;
    signals.push({
      id,
      source:    src,
      type:      typ,
      schemaV:   "1.0.0",
      payload:   { index: i, seed: true, value: Math.random() * 100 },
      traceId:   id,
      tags:      ["seed", src.split(".")[0]!],
      emittedAt: new Date(Date.now() - i * 60_000),
      projectId: project.id,
    });
  }

  await prisma.signal.createMany({ data: signals, skipDuplicates: true });
  console.log(`✓ ${signals.length} signals`);

  // Pipeline
  const pipeline = await prisma.pipeline.upsert({
    where:  { id: "seed-pipeline-00000000000000" },
    update: {},
    create: {
      id:        "seed-pipeline-00000000000000",
      name:      "seed-pipeline",
      status:    PipelineStatus.ACTIVE,
      graph: {
        nodes: [
          { id: "n1", type: "filter",    label: "GitHub only", config: { expression: `signal.source == "github.webhook"` }, timeout_ms: 5000 },
          { id: "n2", type: "transform", label: "Reshape",     config: { expression: `{"id": id, "ref": payload.ref}` },    timeout_ms: 5000 },
          { id: "n3", type: "log",       label: "Log",         config: { level: "info", message: "signal processed" },      timeout_ms: 1000 },
        ],
        edges: [
          { id: "e1", source: "n1", target: "n2", source_handle: "default" },
          { id: "e2", source: "n2", target: "n3", source_handle: "default" },
        ],
      },
      projectId: project.id,
    },
  });
  console.log(`✓ Pipeline: ${pipeline.name}`);

  // Connector
  const connector = await prisma.connector.upsert({
    where:  { id: "seed-connector-0000000000000" },
    update: {},
    create: {
      id:           "seed-connector-0000000000000",
      name:         "seed-github",
      kind:         ConnectorKind.SOURCE,
      type:         "github",
      config:       { events: "push" },
      pluginBinary: "connector-github",
      secretRef:    "seed-webhook-secret",
      projectId:    project.id,
    },
  });
  console.log(`✓ Connector: ${connector.name}`);

  // Rate limit rules
  await prisma.rateLimitRule.createMany({
    data: [
      { endpoint: "POST /v1/signals",            maxRequests: 10000, windowSec: 60, burstMax: 500 },
      { endpoint: "POST /v1/signals/batch",      maxRequests: 1000,  windowSec: 60, burstMax: 100 },
      { endpoint: "GET /v1/orgs/*/signals",      maxRequests: 100,   windowSec: 60, burstMax: 20  },
      { endpoint: "POST /v1/orgs/*/pipelines",   maxRequests: 50,    windowSec: 60, burstMax: 10  },
      { endpoint: "POST /v1/pipelines/*/deploy", maxRequests: 10,    windowSec: 60, burstMax: 5   },
      { endpoint: "POST /v1/labs/*/replay",      maxRequests: 20,    windowSec: 60, burstMax: 5   },
      { endpoint: "POST /v1/billing/*",          maxRequests: 5,     windowSec: 60, burstMax: 2   },
    ],
    skipDuplicates: true,
  });
  console.log("✓ Rate limit rules");

  console.log("\n✅ Seed complete");
  console.log(`   Org slug:    seed-org`);
  console.log(`   Ingest key:  seed-ingest-key-00000000`);
  console.log(`   Pipeline ID: seed-pipeline-00000000000000`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
