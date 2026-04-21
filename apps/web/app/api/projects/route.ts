import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { name, orgId } = await request.json();

  try {
    const project = await prisma.project.create({
      data: {
        name,
        orgId,
      },
    });

    return NextResponse.json({ project });
  } catch (error: any) {
    console.error("Error creating project:", error);
    return new NextResponse(error.message || "Failed to create project", { status: 500 });
  }
}
