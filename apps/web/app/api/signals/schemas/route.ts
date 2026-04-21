import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/signals/schemas?projectId=xxx
 * Returns all inferred signal schemas for a project.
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

  const schemas = await prisma.signalSchema.findMany({
    where: { projectId },
    orderBy: { lastSeenAt: "desc" },
  });

  return NextResponse.json({ ok: true, data: schemas });
}
