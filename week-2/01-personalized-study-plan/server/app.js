import express from "express";
import cors from "cors";
import { createGoalsController } from "./controllers/goals.js";
import { createPlansController } from "./controllers/plans.js";
import { createAiController } from "./controllers/ai.js";
import { createGoalsRouter } from "./routes/goals.js";
import { createPlansRouter } from "./routes/plans.js";
import { createAiRouter } from "./routes/ai.js";

export function createApp(deps = {}) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5173" }));
  app.use(express.json({ limit: "200kb" }));

  const goalsController = createGoalsController(deps);
  const plansController = createPlansController(deps);
  const aiController = createAiController(deps);

  app.get("/", (_req, res) => res.json({ message: "StudyPilot API is running" }));
  app.use("/api/goals", createGoalsRouter(goalsController));
  app.use("/api/plans", createPlansRouter(plansController, aiController));
  app.use("/api/ai", createAiRouter(aiController));

  app.use((_req, res) => res.status(404).json({ error: "Route not found" }));

  app.use((err, _req, res, _next) => {
    if (err instanceof SyntaxError && err.status === 400 && "body" in err) {
      return res.status(400).json({ error: "Invalid JSON payload." });
    }
    if (err.name === "ValidationError" || err.name === "CastError" || err.status === 400) {
      return res.status(400).json({ error: err.message });
    }
    console.error(err.name || "Error", err.message);
    return res.status(500).json({ error: "Server error" });
  });

  return app;
}
