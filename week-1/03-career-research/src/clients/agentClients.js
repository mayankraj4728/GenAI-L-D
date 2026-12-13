import "dotenv/config";
import { ChatGoogle } from "@langchain/google";
import { TavilySearch } from "@langchain/tavily";

/**
 * Initializes the reusable Gemini chat model and Tavily search tool from environment variables.
 */
export function createClients() {
  const geminiKey = process.env.GEMINI_API_KEY;
  if (!geminiKey || !geminiKey.trim()) {
    throw new Error("Missing GEMINI_API_KEY in environment variables");
  }

  const tavilyKey = process.env.TAVILY_API_KEY;
  if (!tavilyKey || !tavilyKey.trim()) {
    throw new Error("Missing TAVILY_API_KEY in environment variables");
  }

  const model = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";
  const llm = new ChatGoogle({
    model,
    apiKey: geminiKey,
    temperature: 0.2,
    maxOutputTokens: Number(process.env.GEMINI_MAX_TOKENS) || 2500
  });

  const searchTool = new TavilySearch({
    maxResults: 5,
    topic: "general",
    searchDepth: "basic"
  });

  return { llm, searchTool, model };
}
