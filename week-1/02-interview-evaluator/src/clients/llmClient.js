import "dotenv/config";
import { ChatGoogle } from "@langchain/google";

/**
 * Creates a reusable LangChain ChatGoogle model client configured from environment variables.
 */
export function createChatModel() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error("Missing GEMINI_API_KEY in environment variables");
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const llm = new ChatGoogle({
    model,
    apiKey,
    temperature: 0.2,
    maxOutputTokens: Number(process.env.GEMINI_MAX_TOKENS) || 1536
  });

  return { llm, model };
}
