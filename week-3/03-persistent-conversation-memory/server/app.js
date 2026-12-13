import express from "express";
import cors from "cors";
import { createConversationRepository } from "./services/conversation.service.js";
import { createChatController } from "./controllers/chat.controller.js";

export function createApp({
  ConversationModel,
  MessageModel,
  repository = createConversationRepository({ ConversationModel, MessageModel }),
  getLlmFn
} = {}) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5177" }));
  app.use(express.json({ limit: "100kb" }));

  const controller = createChatController({ repository, getLlmFn });

  app.get("/health", (_req, res) =>
    res.json({ status: "ok", service: "03-persistent-conversation-memory" })
  );
  app.post("/api/ai/chat", controller.chat);
  app.post("/api/tutor/chat", controller.chat);
  app.get("/api/conversations", controller.listConversations);
  app.get("/api/conversations/:id/messages", controller.getConversationMessages);

  app.use((_req, res) => res.status(404).json({ error: "Route not found" }));

  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    console.error(err.name || "Error", err.message);
    return res.status(500).json({ error: "Server error" });
  });

  return app;
}
