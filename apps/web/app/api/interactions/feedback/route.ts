import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest) {
  try {
    const { userId, input, output, feedback } = await req.json();

    // Find the most recent interaction matching this input/output
    const interaction = await prisma.interaction.findFirst({
      where: {
        userId,
        input: input,
        output: output,
      },
      orderBy: { createdAt: "desc" },
    });

    if (!interaction) {
      // Create a new one if not found (fallback)
      await prisma.interaction.create({
        data: {
          userId,
          input,
          output: output || "No output",
          feedback,
          agentId: "nvidia-email-v1",
        },
      });
    } else {
      await prisma.interaction.update({
        where: { id: interaction.id },
        data: { feedback },
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: String(error.message) }, { status: 500 });
  }
}