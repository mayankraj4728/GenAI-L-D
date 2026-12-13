import "dotenv/config";
import { GoogleGenAI } from "@google/genai";

/**
 * Creates a reusable Gemini SDK client configured from environment variables.
 * Never logs or exposes the API key.
 */
export function createGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || !apiKey.trim()) {
    throw new Error("Missing GEMINI_API_KEY in environment variables");
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: { timeout: 15000 }
  });

  return { ai, model };
}
