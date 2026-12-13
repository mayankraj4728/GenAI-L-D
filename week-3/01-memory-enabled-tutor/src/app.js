import express from "express";
import cors from "cors";
import { createMemoryStore } from "./services/memoryService.js";
import {
  isValidConversationId,
  runTutorTurn,
  validateTutorChatRequest
} from "./services/tutorService.js";

export function createApp({ getLlmFn, memoryStore = createMemoryStore() }) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "100kb" }));

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    return next(err);
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "01-memory-enabled-tutor" });
  });

  app.post("/api/tutor/chat", async (req, res) => {
    const validation = validateTutorChatRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    const { conversationId, prompt } = validation.data;

    try {
      const llm = getLlmFn();
      const response = await runTutorTurn({
        llm,
        memoryStore,
        conversationId,
        prompt
      });
      return res.status(200).json({ conversationId, response });
    } catch (error) {
      console.error("Tutor chat failed:", error.message);
      return res.status(502).json({ error: "AI service failed." });
    }
  });

  app.delete("/api/tutor/conversations/:id", (req, res) => {
    if (!isValidConversationId(req.params.id)) {
      return res.status(400).json({
        error: "conversationId must be 1-100 characters using letters, digits, hyphens, or underscores."
      });
    }
    memoryStore.deleteConversation(req.params.id);
    return res.status(204).end();
  });

  return app;
}
