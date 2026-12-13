import express from "express";
import cors from "cors";
import { createRubricsController } from "./controllers/rubrics.js";
import { createSubmissionsController } from "./controllers/submissions.js";
import { createReviewsController } from "./controllers/reviews.js";
import { createRubricsRouter } from "./routes/rubrics.js";
import { createSubmissionsRouter } from "./routes/submissions.js";
import { createReviewsRouter } from "./routes/reviews.js";

export function createApp(deps = {}) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5175" }));
  app.use(express.json({ limit: "250kb" }));

  const rubricsController = createRubricsController(deps);
  const submissionsController = createSubmissionsController(deps);
  const reviewsController = createReviewsController(deps);

  app.get("/", (_req, res) =>
    res.json({ message: "Project Submission Review Dashboard API is running" })
  );
  app.use("/api/rubrics", createRubricsRouter(rubricsController));
  app.use("/api/submissions", createSubmissionsRouter(submissionsController, reviewsController));
  app.use("/api/reviews", createReviewsRouter(reviewsController));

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
