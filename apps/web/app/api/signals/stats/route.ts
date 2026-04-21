import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";

/**
 * GET /api/signals/stats?projectId=xxx
 * Returns signal statistics for a project: counts by source, by type,
 * recent throughput, total count, etc.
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

  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

  // Run queries in parallel for performance
  const [totalCount, lastHourCount, lastDayCount, lastWeekCount, recentSignals, schemaCount] = await Promise.all([
    prisma.signal.count({ where: { projectId } }),
    prisma.signal.count({ where: { projectId, ingestedAt: { gte: oneHourAgo } } }),
    prisma.signal.count({ where: { projectId, ingestedAt: { gte: oneDayAgo } } }),
    prisma.signal.count({ where: { projectId, ingestedAt: { gte: sevenDaysAgo } } }),
    prisma.signal.findMany({
      where: { projectId },
      select: { source: true, type: true, ingestedAt: true },
      take: 500,
      orderBy: { ingestedAt: "desc" },
    }),
    prisma.signalSchema.count({ where: { projectId } }),
  ]);

  // Compute source and type breakdowns from recent signals
  const sourceCounts: Record<string, number> = {};
  const typeCounts: Record<string, number> = {};
  const hourlyBuckets: Record<string, number> = {};

  for (const sig of recentSignals) {
    sourceCounts[sig.source] = (sourceCounts[sig.source] || 0) + 1;
    typeCounts[sig.type] = (typeCounts[sig.type] || 0) + 1;

    const hour = new Date(sig.ingestedAt).toISOString().slice(0, 13);
    hourlyBuckets[hour] = (hourlyBuckets[hour] || 0) + 1;
  }

  // Sort breakdowns by count
  const topSources = Object.entries(sourceCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([source, count]) => ({ source, count }));

  const topTypes = Object.entries(typeCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([type, count]) => ({ type, count }));

  // Build throughput timeline (last 24 hours, hourly)
  const throughput = Object.entries(hourlyBuckets)
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([hour, count]) => ({ hour, count }));

  // Compute avg signals per minute (last hour)
  const avgPerMinute = lastHourCount > 0 ? Math.round(lastHourCount / 60) : 0;

  return NextResponse.json({
    ok: true,
    data: {
      totalCount,
      lastHourCount,
      lastDayCount,
      lastWeekCount,
      avgPerMinute,
      schemaCount,
      topSources,
      topTypes,
      throughput,
    },
  });
}
