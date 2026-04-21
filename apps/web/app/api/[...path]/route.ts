import { env } from "@isc/env";
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: NextRequest, props: { params: Promise<{ path: string[] }> }) {
  return proxy(req, await props.params);
}

export async function POST(req: NextRequest, props: { params: Promise<{ path: string[] }> }) {
  return proxy(req, await props.params);
}

export async function PUT(req: NextRequest, props: { params: Promise<{ path: string[] }> }) {
  return proxy(req, await props.params);
}

export async function DELETE(req: NextRequest, props: { params: Promise<{ path: string[] }> }) {
  return proxy(req, await props.params);
}

async function proxy(req: NextRequest, { path }: { path: string[] }) {
  const supabase = await createClient();
  const { data: { session } } = await supabase.auth.getSession();
  const token = session?.access_token;

  if (!token) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const searchParams = req.nextUrl.searchParams.toString();
  const queryString = searchParams ? `?${searchParams}` : "";
  
  const apiUrl = env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";
  const url = `${apiUrl}/v1/${path.join("/")}${queryString}`;

  const body = req.method !== "GET" && req.method !== "HEAD" ? await req.blob() : undefined;

  const res = await fetch(url, {
    method: req.method,
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": req.headers.get("Content-Type") || "application/json",
    },
    body,
  });

  const contentType = res.headers.get("Content-Type");
  if (contentType?.includes("application/json")) {
    const data = await res.json();
    return NextResponse.json(data, { status: res.status });
  }

  const text = await res.text();
  return new NextResponse(text, { status: res.status, headers: { "Content-Type": contentType || "text/plain" } });
}
