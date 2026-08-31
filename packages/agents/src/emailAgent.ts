import { StateGraph, END } from "@langchain/langgraph";
import { HumanMessage, SystemMessage } from "@langchain/core/messages";
import OpenAI from "openai";

interface EmailAgentState {
  userId: string;
  emailContent: string;
  draftReply: string;
  userEditAction: "SEND" | "EDIT" | "IGNORE";
  memoryContext: string;
}

// Use OpenAI SDK with NVIDIA NIM endpoint
const client = new OpenAI({
  baseURL: "https://integrate.api.nvidia.com/v1",
  apiKey: process.env.NVIDIA_API_KEY,
});

// Retry logic with exponential backoff
async function callNvidiaWithRetry(
  messages: any[],
  model: string,
  temperature: number,
  maxRetries = 3
): Promise<any> {
  let attempt = 0;
  while (attempt < maxRetries) {
    try {
      const response = await client.chat.completions.create({
        model,
        messages,
        temperature,
      });
      return response;
    } catch (error) {
      attempt++;
      if (attempt >= maxRetries) throw error;
      const delay = Math.pow(2, attempt) * 1000;
      console.log(`🔄 Retry ${attempt} for NVIDIA API... waiting ${delay}ms`);
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

export const emailAgent = new StateGraph<EmailAgentState>({
  channels: {
    userId: { value: (a, b) => a || b },
    emailContent: { value: (a, b) => a || b },
    draftReply: { value: (a, b) => a || b },
    userEditAction: { value: (a, b) => a || b },
    memoryContext: { value: (a, b) => a || b },
  },
})
  .addNode("draft", async (state) => {
    const response = await callNvidiaWithRetry(
      [
        {
          role: "system",
          content: `You are an executive assistant. User prefers ${state.memoryContext || "concise, bullet-point emails"}.`,
        },
        {
          role: "user",
          content: `Draft a reply to this email: ${state.emailContent}`,
        },
      ],
      "meta/llama-3.1-8b-instruct",
      0.5
    );
    return { draftReply: response.choices[0].message.content || "" };
  })
  .addNode("reflect", async (state) => {
    if (state.userEditAction === "EDIT") {
      console.log("📝 NVIDIA Evolution trigger: adjusting persona...");
    }
    return {};
  })
  .addEdge("draft", "reflect")
  .addEdge("reflect", END);