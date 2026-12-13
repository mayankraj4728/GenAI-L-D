import express from "express";
import { analyzeCareerProfile, validateCareerRequest } from "./services/careerService.js";

/**
 * Builds the Express application with an injectable agent for testability.
 */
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
    res.json({ status: "ok", service: "03-career-research" });
  });

  app.post("/career/analyze", async (req, res) => {
    const validation = validateCareerRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const response = await analyzeCareerProfile(agent, validation.data);
      return res.status(200).json({ response });
    } catch (error) {
      console.error("Career analysis failed:", error.message);
      return res.status(502).json({ error: "Failed to analyze career requirements." });
    }
  });

  return app;
}
