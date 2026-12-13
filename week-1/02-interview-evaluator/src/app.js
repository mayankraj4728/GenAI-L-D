import express from "express";
import {
  evaluateInterviewAnswer,
  validateEvaluationRequest
} from "./services/evaluationService.js";

/**
 * Builds the Express application with an injectable LangChain model for testability.
 */
export function createApp({ llm }) {
  const app = express();
  app.use(express.json());

  app.use((err, _req, res, next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    return next(err);
  });

  app.get("/health", (_req, res) => {
    res.json({ status: "ok", service: "02-interview-evaluator" });
  });

  app.post("/interview/evaluate", async (req, res) => {
    const validation = validateEvaluationRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const response = await evaluateInterviewAnswer(llm, validation.data);
      return res.status(200).json({ response });
    } catch (error) {
      console.error("Interview evaluation failed:", error.message);
      return res.status(502).json({ error: "Failed to evaluate interview answer." });
    }
  });

  return app;
}
