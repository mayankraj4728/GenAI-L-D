import express from "express";
import cors from "cors";
import { createProfilesController } from "./controllers/profiles.js";
import { createPracticeController } from "./controllers/practice.js";
import { createProfilesRouter } from "./routes/profiles.js";
import { createPracticeRouter } from "./routes/practice.js";

export function createApp(deps = {}) {
  const app = express();
  app.use(cors({ origin: process.env.CLIENT_ORIGIN || "http://localhost:5174" }));
  app.use(express.json({ limit: "200kb" }));

  const profilesController = createProfilesController(deps);
  const practiceController = createPracticeController(deps);

  app.get("/", (_req, res) =>
    res.json({ message: "Interview Preparation Workspace API is running" })
  );
  app.use("/api/profiles", createProfilesRouter(profilesController));
  app.use("/api/practice", createPracticeRouter(practiceController));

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
