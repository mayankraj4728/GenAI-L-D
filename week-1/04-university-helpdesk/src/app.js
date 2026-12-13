import express from "express";
import { answerHelpdeskPrompt, validateHelpdeskRequest } from "./services/helpdeskService.js";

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
    res.json({ status: "ok", service: "04-university-helpdesk" });
  });

  app.post("/helpdesk/chat", async (req, res) => {
    const validation = validateHelpdeskRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const response = await answerHelpdeskPrompt(agent, validation.data.prompt);
      return res.status(200).json({ response });
    } catch (error) {
      console.error("Helpdesk agent failed:", error.message);
      return res.status(502).json({ error: "Failed to process helpdesk request." });
    }
  });

  return app;
}
