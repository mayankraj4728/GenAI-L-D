import express from "express";
import { generateSupportReply, validateSupportRequest } from "./services/supportService.js";

/**
 * Builds the Express application with an injectable Gemini client for testability.
 */
export function createApp({ ai, model }) {
  const app = express();
  app.use(express.json());

  // Handle malformed JSON request bodies cleanly with HTTP 400
  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    return next(err);
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "01-customer-support" });
  });

  app.post("/support/reply", async (req, res) => {
    const validation = validateSupportRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const response = await generateSupportReply({ ai, model }, validation.data);
      return res.status(200).json({ response });
    } catch (error) {
      console.error("Support reply generation failed:", error.message);
      return res.status(502).json({ error: "Failed to generate customer support reply." });
    }
  });

  return app;
}
