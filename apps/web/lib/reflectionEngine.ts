import { prisma } from "./prisma";
import OpenAI from "openai";

// Initialize OpenAI client with NVIDIA NIM endpoint
const client = new OpenAI({
  baseURL: "https://integrate.api.nvidia.com/v1",
  apiKey: process.env.NVIDIA_API_KEY,
});

/**
 * Run the reflection engine for a specific user.
 * It analyses past "EDIT" interactions, extracts style preferences,
 * and updates the user's persona in the database.
 *
 * @param userId - The Clerk user ID (string)
 * @returns A summary message and the inferred persona (or null)
 */
export async function runReflection(userId: string): Promise<{
  message: string;
  persona: Record<string, any> | null;
}> {
  try {
    // 1. Fetch all interactions with feedback = "EDIT" for this user
    const interactions = await prisma.interaction.findMany({
      where: {
        userId: userId,
        feedback: "EDIT",
      },
      take: 100, // limit to latest 100 edits
      orderBy: { createdAt: "desc" },
    });

    // 2. If not enough data, return early
    if (interactions.length < 5) {
      return {
        message: `Not enough data (need at least 5 edits). Current edits: ${interactions.length}`,
        persona: null,
      };
    }

    // 3. Build a summarisation prompt from the examples
    const examples = interactions
      .map(
        (i, idx) =>
          `Example ${idx + 1}:\nOriginal email: ${i.input}\nUser edited draft: ${i.output}`
      )
      .join("\n\n");

    // 4. Call NVIDIA NIM to infer style preferences
    const response = await client.chat.completions.create({
      model: "meta/llama-3.1-8b-instruct",
      messages: [
        {
          role: "system",
          content:
            "You are an AI that extracts writing style preferences from examples. Output a concise JSON object with exactly these keys: tone (formal/casual/friendly), verbosity (concise/detailed), bulletPoints (true/false), formality (high/medium/low).",
        },
        {
          role: "user",
          content: `Analyse these edits and infer the user's style preferences:\n\n${examples}`,
        },
      ],
      temperature: 0.3,
      response_format: { type: "json_object" }, // ensure valid JSON
    });

    // 5. Parse the response
    const content = response.choices[0]?.message?.content || "{}";
    let persona: Record<string, any>;
    try {
      persona = JSON.parse(content);
    } catch (parseError) {
      console.warn("Failed to parse reflection response as JSON:", content);
      // Fallback to a default persona
      persona = {
        tone: "friendly",
        verbosity: "concise",
        bulletPoints: true,
        formality: "medium",
      };
    }

    // 6. Ensure the user exists in the database (upsert)
    //    We may not have the user's email, so we use a placeholder.
    //    Later, a Clerk webhook can update the email field.
    const user = await prisma.user.upsert({
      where: { id: userId },
      update: {
        persona: persona,
      },
      create: {
        id: userId,
        email: `${userId}@clerk-user`, // placeholder, will be updated via webhook
        persona: persona,
      },
    });

    // 7. Return success
    return {
      message: `Reflection complete. Inferred preferences: ${JSON.stringify(persona)}`,
      persona,
    };
  } catch (error: any) {
    console.error("Reflection engine error:", error);
    return {
      message: `Error during reflection: ${error.message || "Unknown error"}`,
      persona: null,
    };
  }
}