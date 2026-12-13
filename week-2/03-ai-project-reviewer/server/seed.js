import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import Rubric from "./models/Rubric.js";
import Submission from "./models/Submission.js";

async function seed() {
  await connectDB();

  let rubric = await Rubric.findOne({ title: "Express API Assignment Rubric" });
  if (!rubric) {
    rubric = await Rubric.create({
      title: "Express API Assignment Rubric",
      assignmentInstructions:
        "Build a REST API endpoint with input validation, proper HTTP status codes, clean error handling, and modular separation of concerns.",
      criteria: [
        {
          name: "Functionality",
          description: "Endpoint fulfills the specified API contract and business rules."
        },
        {
          name: "Validation",
          description: "Rejects invalid or missing inputs with HTTP 400 before downstream calls."
        },
        {
          name: "Error Handling",
          description: "Catches upstream/database failures gracefully without leaking stack traces."
        },
        {
          name: "Code Organization",
          description: "Separates routes, controllers, services, and prompts cleanly."
        }
      ]
    });
    console.log("Seeded rubric:", rubric._id.toString());
  }

  const existingSubmissions = await Submission.countDocuments({ rubricId: rubric._id });
  if (existingSubmissions === 0) {
    await Submission.create([
      {
        rubricId: rubric._id,
        projectName: "Student Sample — Task Tracker API",
        summary:
          "Implemented POST /tasks with Express and Mongoose. Validates non-empty title and returns 400 for invalid bodies.",
        codeExcerpt: `export async function createTask(req, res) {
  const { title } = req.body ?? {};
  if (typeof title !== "string" || !title.trim()) {
    return res.status(400).json({ error: "Title required" });
  }
  const task = await Task.create({ title: title.trim() });
  return res.status(201).json(task);
}`,
        status: "pending"
      },
      {
        rubricId: rubric._id,
        projectName: "Student Sample — Summary Only Submission",
        summary:
          "Built a REST API for notes management. Included validation and error handling middleware.",
        codeExcerpt: "",
        status: "pending"
      }
    ]);
    console.log("Seeded synthetic submissions.");
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
