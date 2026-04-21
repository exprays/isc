import { env } from "@isc/env";
import prisma from "@/lib/prisma";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const projectId = req.nextUrl.searchParams.get("projectId");
  if (!projectId) {
    return NextResponse.json({ error: "projectId required" }, { status: 400 });
  }

  // Try the Go API gateway first; fall back to issuing a token directly via DB
  // if the gateway is unavailable (e.g. local dev without Go services running).
  try {
    const session = await supabase.auth.getSession();
    const token = session.data.session?.access_token;

    const apiUrl = env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
    const res = await fetch(
      `${apiUrl}/v1/orgs/_/projects/${projectId}/ws-token`,
      {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(3000),
      }
    );

    if (res.ok) {
      const data = await res.json();
      return NextResponse.json(data);
    }
  } catch {
    // API gateway unreachable — fall through to direct token issuance
  }

  // Fallback: create a WsToken directly in the database
  // This allows the dashboard to work in local dev without the full Go stack
  try {
    const wsToken = await prisma.wsToken.create({
      data: {
        userId: user.id,
        projectId,
        expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 min
      },
    });
    return NextResponse.json({ token: wsToken.token });
  } catch (err) {
    return NextResponse.json(
      { error: "ws_unavailable", token: null },
      { status: 503 }
    );
  }
}
