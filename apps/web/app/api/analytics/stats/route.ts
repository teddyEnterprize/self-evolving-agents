import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

export async function GET() {
     const { userId } = await auth(); // Get authenticated user
  if (!userId) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    // Total interactions
    const totalInteractions = await prisma.interaction.count();

    // Total edits (feedback = "EDIT")
    const totalEdits = await prisma.interaction.count({
      where: { feedback: "EDIT" },
    });

    // Unique users
    const uniqueUsers = (await prisma.user.findMany({ select: { id: true } })).length;

    // Daily interactions (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const dailyRaw = await prisma.interaction.groupBy({
      by: ["createdAt"],
      _count: { id: true },
      where: {
        createdAt: { gte: sevenDaysAgo },
      },
      orderBy: { createdAt: "asc" },
    });

    const dailyData = dailyRaw.map((d) => ({
      date: d.createdAt.toISOString().split("T")[0],
      count: d._count.id,
    }));

    // Agent distribution (hardcoded for now – can be extended)
    const agentDistribution = [
      { name: "Email Sentinel", value: await prisma.interaction.count({ where: { agentId: "nvidia-email-v1" } }) },
      { name: "Invoice Wizard", value: 0 },
      { name: "Call Analyst", value: 0 },
    ];

    // Feedback breakdown
    const sendCount = await prisma.interaction.count({ where: { feedback: "SEND" } });
    const editCount = await prisma.interaction.count({ where: { feedback: "EDIT" } });
    const feedbackData = [
      { name: "👍 Good (SEND)", value: sendCount },
      { name: "👎 Needs Edit (EDIT)", value: editCount },
    ];

    const feedbackRatio = totalInteractions > 0 ? sendCount / totalInteractions : 0;

    return NextResponse.json({
      totalInteractions,
      totalEdits,
      uniqueUsers,
      dailyData,
      agentDistribution,
      feedbackData,
      feedbackRatio,
    });
  } catch (error: any) {
    return NextResponse.json({ error: String(error.message) }, { status: 500 });
  }
}