import { env } from "@isc/env";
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

  const session = await supabase.auth.getSession();
  const token = session.data.session?.access_token;

  const res = await fetch(
    `${env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080"}/v1/orgs/_/projects/${projectId}/ws-token`,
    {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    }
  );

  const data = await res.json();
  return NextResponse.json(data);
}
