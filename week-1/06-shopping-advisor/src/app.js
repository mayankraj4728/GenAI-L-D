import express from "express";
import { answerShoppingPrompt, validateShoppingRequest } from "./services/shoppingService.js";

export function createApp({ agent }) {
  const app = express();
  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    return next(err);
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "06-shopping-advisor" });
  });

  app.post("/shopping/chat", async (req, res) => {
    const validation = validateShoppingRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const response = await answerShoppingPrompt(agent, validation.data.prompt);
      return res.status(200).json({ response });
    } catch (error) {
      console.error("Shopping advisor failed:", error.message);
      return res.status(502).json({ error: "Failed to process shopping request." });
    }
  });

  return app;
}
