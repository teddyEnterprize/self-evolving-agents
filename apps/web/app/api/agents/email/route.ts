import { NextRequest } from "next/server";
import { emailAgent } from "@repo/agents";
import { prisma } from "@/lib/prisma";
import { getCached, setCache } from "@/lib/cache";
import { auth } from "@clerk/nextjs/server";

export async function POST(req: NextRequest) {
  const { userId } = await auth(); // Get authenticated user
  if (!userId) {
    return new Response("Unauthorized", { status: 401 });
  }
  const { emailContent } = await req.json();

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        // 1. Check cache
        const cacheKey = `${userId}-${emailContent.substring(0, 100)}`;
        const cached = getCached(cacheKey);
        if (cached) {
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({ type: "cached", message: "Cached response found! ⚡" })}\n\n`
            )
          );
          controller.enqueue(
            encoder.encode(`data: ${JSON.stringify({ type: "draft", content: cached })}\n\n`)
          );
          controller.close();
          return;
        }

        // 2. Send initial status
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "status", message: "🧠 NVIDIA NIM thinking..." })}\n\n`
          )
        );

        // 3. Invoke the agent (with retry logic inside)
        const result = await emailAgent.invoke({
          userId,
          emailContent,
          userEditAction: "SEND",
          memoryContext: "Creative, friendly, concise.",
          draftReply: "",
        });

        const draft = result.draftReply;

        // 4. Cache the result
        setCache(cacheKey, draft);

        // 5. Store interaction for evolution learning
        await prisma.interaction.create({
          data: {
            input: emailContent,
            output: draft,
            feedback: "SEND",
            userId: userId,
            agentId: "nvidia-email-v1",
          },
        });

        // 6. Send draft
        controller.enqueue(
          encoder.encode(`data: ${JSON.stringify({ type: "draft", content: draft })}\n\n`)
        );
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "status", message: "✅ Draft ready." })}\n\n`
          )
        );
        controller.close();
      } catch (error: any) {
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: "error", message: String(error.message || error) })}\n\n`
          )
        );
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    },
  });
}