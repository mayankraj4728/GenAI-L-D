import express from "express";
import { answerExpensePrompt, validateExpenseRequest } from "./services/expenseService.js";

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
    res.json({ status: "ok", service: "05-expense-assistant" });
  });

  app.post("/expenses/chat", async (req, res) => {
    const validation = validateExpenseRequest(req.body);
    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    try {
      const response = await answerExpensePrompt(agent, validation.data);
      return res.status(200).json({ response });
    } catch (error) {
      console.error("Expense assistant failed:", error.message);
      return res.status(502).json({ error: "Failed to process expense query." });
    }
  });

  return app;
}
