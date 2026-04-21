import * as dotenv from "dotenv";
import path from "path";
dotenv.config({ path: path.resolve(__dirname, "../../../.env.local") });
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log("🗑  De-seeding ISC test data...");

  const org = await prisma.organization.findUnique({ where: { slug: "seed-org" } });
  if (!org) { console.log("Nothing to deseed."); return; }

  const projects = await prisma.project.findMany({ where: { orgId: org.id } });
  const projectIds = projects.map((p) => p.id);

  await prisma.signal.deleteMany({ where: { projectId: { in: projectIds } } });
  await prisma.connector.deleteMany({ where: { projectId: { in: projectIds } } });
  await prisma.pipeline.deleteMany({ where: { projectId: { in: projectIds } } });
  await prisma.project.deleteMany({ where: { orgId: org.id } });
  await prisma.organization.delete({ where: { id: org.id } });

  await prisma.rateLimitRule.deleteMany({
    where: { endpoint: { in: [
      "POST /v1/signals", "POST /v1/signals/batch",
      "GET /v1/orgs/*/signals", "POST /v1/orgs/*/pipelines",
      "POST /v1/pipelines/*/deploy", "POST /v1/labs/*/replay",
      "POST /v1/billing/*",
    ]}},
  });

  console.log("✅ Deseed complete");
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
