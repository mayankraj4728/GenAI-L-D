import express from "express";
import cors from "cors";
import { TUTOR_SYSTEM_PROMPT } from "./prompts/tutorPrompt.js";
import { createMemoryStore } from "./services/memory.service.js";
import { getChatModel } from "./services/llm.service.js";

const CONVERSATION_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

export function isValidConversationId(id) {
  return typeof id === "string" && CONVERSATION_ID_PATTERN.test(id);
}

export function extractModelText(result) {
  if (!result) return "";
  if (typeof result.text === "string" && result.text.trim()) {
    return result.text.trim();
  }
  if (typeof result.content === "string") {
    return result.content.trim();
  }
  if (Array.isArray(result.content)) {
    return result.content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && typeof part.text === "string") {
          return part.text;
        }
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}

export function createApp({ getLlmFn = getChatModel, memoryStore = createMemoryStore() } = {}) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5176" }));
  app.use(express.json({ limit: "100kb" }));

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    return next(err);
  });

  async function handleChat(req, res) {
    const { conversationId, prompt } = req.body ?? {};
    if (!isValidConversationId(conversationId)) {
      return res.status(400).json({
        error: "conversationId must be 1-100 characters using letters, digits, hyphens, or underscores."
      });
    }
    if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 10000) {
      return res.status(400).json({ error: "prompt must be a non-empty string up to 10000 characters." });
    }

    const cleanPrompt = prompt.trim();
    const history = memoryStore.getHistory(conversationId);
    const messages = [
      { role: "system", content: TUTOR_SYSTEM_PROMPT },
      ...history,
      { role: "user", content: cleanPrompt }
    ];

    try {
      const llm = getLlmFn();
      const result = await llm.invoke(messages);
      const response = extractModelText(result);
      if (!response) {
        return res.status(502).json({ error: "AI returned an empty response." });
      }
      memoryStore.appendTurn(conversationId, cleanPrompt, response);
      return res.status(200).json({ conversationId, response });
    } catch (error) {
      console.error("Chat invocation failed:", error.message);
      return res.status(502).json({ error: "AI service failed." });
    }
  }

  app.get("/health", (_req, res) => res.json({ status: "ok", service: "02-multi-chat-frontend" }));
  app.post("/api/tutor/chat", handleChat);
  app.post("/api/ai/chat", handleChat);

  app.delete("/api/tutor/conversations/:id", (req, res) => {
    if (!isValidConversationId(req.params.id)) {
      return res.status(400).json({ error: "Invalid conversationId." });
    }
    memoryStore.deleteConversation(req.params.id);
    return res.status(204).end();
  });

  return app;
}
