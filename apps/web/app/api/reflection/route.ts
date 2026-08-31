import { NextRequest, NextResponse } from "next/server";
import { runReflection } from "@/lib/reflectionEngine";
import { auth } from "@clerk/nextjs/server";


export async function POST(req: NextRequest) {
    const { userId } = await auth(); // Get authenticated user
  if (!userId) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    const body = await req.json();
    const result = await runReflection(userId);
    return NextResponse.json(result);
  } catch (error: any) {
    return NextResponse.json(
      { message: `Error: ${String(error.message)}` },
      { status: 500 }
    );
  }
}