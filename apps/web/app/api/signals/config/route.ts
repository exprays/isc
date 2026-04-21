import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/signals/config?projectId=xxx
 * Returns the signal config for a project. Creates default config if none exists.
 */
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const projectId = req.nextUrl.searchParams.get("projectId");
  if (!projectId) return NextResponse.json({ error: "projectId required" }, { status: 400 });

  // Verify membership
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { org: { include: { members: { where: { userId: user.id } } } } },
  });
  if (!project || project.org.members.length === 0) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  // Upsert default config if none exists
  let config = await prisma.signalConfig.findUnique({ where: { projectId } });
  if (!config) {
    config = await prisma.signalConfig.create({ data: { projectId } });
  }

  return NextResponse.json({ ok: true, data: config });
}

/**
 * PUT /api/signals/config
 * Update signal configuration for a project. Requires ADMIN+ role.
 */
export async function PUT(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json();
  const { projectId, ...updates } = body;

  if (!projectId) return NextResponse.json({ error: "projectId required" }, { status: 400 });

  // Verify membership + role (ADMIN or OWNER)
  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { org: { include: { members: { where: { userId: user.id } } } } },
  });
  if (!project || project.org.members.length === 0) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const member = project.org.members[0]!
  if (member?.role !== "OWNER" && member?.role !== "ADMIN") {
    return NextResponse.json({ error: "insufficient permissions" }, { status: 403 });
  }

  // Whitelist allowed fields
  const allowedFields = [
    "retentionDays", "maxPayloadBytes", "samplingRate", "batchMaxSize",
    "schemaEnforcement", "schemaDriftAlerts", "dedupeWindowSec", "dedupeEnabled",
    "rateLimitPerMin", "rateLimitBurstMax", "autoTaggingEnabled",
    "signalTtlEnabled", "defaultTtlHours",
  ];

  const safeUpdates: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (key in updates) safeUpdates[key] = updates[key];
  }

  // Validate critical constraints
  if (typeof safeUpdates.samplingRate === "number") {
    if (safeUpdates.samplingRate < 0 || safeUpdates.samplingRate > 1) {
      return NextResponse.json({ error: "samplingRate must be between 0 and 1" }, { status: 400 });
    }
  }
  if (typeof safeUpdates.retentionDays === "number") {
    if (safeUpdates.retentionDays < 1 || safeUpdates.retentionDays > 2555) {
      return NextResponse.json({ error: "retentionDays must be between 1 and 2555 (7 years)" }, { status: 400 });
    }
  }
  if (typeof safeUpdates.maxPayloadBytes === "number") {
    if (safeUpdates.maxPayloadBytes < 1024 || safeUpdates.maxPayloadBytes > 10485760) {
      return NextResponse.json({ error: "maxPayloadBytes must be between 1KB and 10MB" }, { status: 400 });
    }
  }

  const config = await prisma.signalConfig.upsert({
    where: { projectId },
    update: safeUpdates,
    create: { projectId, ...safeUpdates },
  });

  return NextResponse.json({ ok: true, data: config });
}
