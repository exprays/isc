import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/signals/rules?projectId=xxx
 * List all signal rules for a project.
 */
export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const projectId = req.nextUrl.searchParams.get("projectId");
  if (!projectId) return NextResponse.json({ error: "projectId required" }, { status: 400 });

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { org: { include: { members: { where: { userId: user.id } } } } },
  });
  if (!project || project.org.members.length === 0) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const rules = await prisma.signalRule.findMany({
    where: { projectId },
    orderBy: { priority: "asc" },
  });

  return NextResponse.json({ ok: true, data: rules });
}

/**
 * POST /api/signals/rules
 * Create a new signal rule.
 */
export async function POST(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json();
  const { projectId, name, description, type, priority, conditions, action } = body;

  if (!projectId || !name || !type || !conditions || !action) {
    return NextResponse.json({ error: "missing required fields" }, { status: 400 });
  }

  const validTypes = ["drop", "sample", "tag", "route", "transform"];
  if (!validTypes.includes(type)) {
    return NextResponse.json({ error: `type must be one of: ${validTypes.join(", ")}` }, { status: 400 });
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { org: { include: { members: { where: { userId: user.id } } } } },
  });
  if (!project || project.org.members.length === 0) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const member = project.org.members[0]!;
  if (member.role !== "OWNER" && member.role !== "ADMIN" && member.role !== "DEVELOPER") {
    return NextResponse.json({ error: "insufficient permissions" }, { status: 403 });
  }

  const rule = await prisma.signalRule.create({
    data: {
      projectId,
      name,
      description: description || null,
      type,
      priority: priority || 100,
      conditions,
      action,
    },
  });

  return NextResponse.json({ ok: true, data: rule });
}

/**
 * PUT /api/signals/rules
 * Update a signal rule.
 */
export async function PUT(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const body = await req.json();
  const { id, projectId, ...updates } = body;

  if (!id || !projectId) {
    return NextResponse.json({ error: "id and projectId required" }, { status: 400 });
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { org: { include: { members: { where: { userId: user.id } } } } },
  });
  if (!project || project.org.members.length === 0) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const member = project.org.members[0]!;
  if (member.role !== "OWNER" && member.role !== "ADMIN" && member.role !== "DEVELOPER") {
    return NextResponse.json({ error: "insufficient permissions" }, { status: 403 });
  }

  const allowedFields = ["name", "description", "type", "priority", "enabled", "conditions", "action"];
  const safeUpdates: Record<string, unknown> = {};
  for (const key of allowedFields) {
    if (key in updates) safeUpdates[key] = updates[key];
  }

  const rule = await prisma.signalRule.update({
    where: { id },
    data: safeUpdates,
  });

  return NextResponse.json({ ok: true, data: rule });
}

/**
 * DELETE /api/signals/rules?id=xxx&projectId=xxx
 * Delete a signal rule.
 */
export async function DELETE(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const id = req.nextUrl.searchParams.get("id");
  const projectId = req.nextUrl.searchParams.get("projectId");

  if (!id || !projectId) {
    return NextResponse.json({ error: "id and projectId required" }, { status: 400 });
  }

  const project = await prisma.project.findUnique({
    where: { id: projectId },
    include: { org: { include: { members: { where: { userId: user.id } } } } },
  });
  if (!project || project.org.members.length === 0) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }

  const member = project.org.members[0]!;
  if (member.role !== "OWNER" && member.role !== "ADMIN") {
    return NextResponse.json({ error: "insufficient permissions" }, { status: 403 });
  }

  await prisma.signalRule.delete({ where: { id } });

  return NextResponse.json({ ok: true });
}
