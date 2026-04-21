import { createClient } from "@/lib/supabase/server";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return new NextResponse("Unauthorized", { status: 401 });
  }

  const { name, slug } = await request.json();

  try {
    const org = await prisma.organization.create({
      data: {
        name,
        slug,
        members: {
          create: {
            userId: user.id,
            role: "OWNER",
          },
        },
        projects: {
          create: {
            name: "Default Project",
          }
        }
      },
    });

    return NextResponse.json({ org });
  } catch (error: any) {
    console.error("Error creating org:", error);
    return new NextResponse(error.message || "Failed to create organization", { status: 500 });
  }
}
