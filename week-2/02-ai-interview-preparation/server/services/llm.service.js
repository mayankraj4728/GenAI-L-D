import "dotenv/config";
import { ChatGoogle } from "@langchain/google";

let cachedModel = null;

export function getChatModel() {
  if (cachedModel) return cachedModel;

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error("Missing GEMINI_API_KEY in .env");
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  cachedModel = new ChatGoogle({
    model,
    apiKey,
    temperature: 0.2,
    maxOutputTokens: Number(process.env.GEMINI_MAX_TOKENS) || 3072
  });

  return cachedModel;
}
