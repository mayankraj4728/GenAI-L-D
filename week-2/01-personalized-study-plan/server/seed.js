import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import StudyGoal from "./models/StudyGoal.js";

async function seed() {
  await connectDB();

  const deadline = new Date();
  deadline.setUTCHours(0, 0, 0, 0);
  deadline.setUTCDate(deadline.getUTCDate() + 4);

  const existing = await StudyGoal.findOne({ subject: "React" });
  if (existing) {
    console.log("Seed goal already exists:", existing._id.toString());
  } else {
    const goal = await StudyGoal.create({
      subject: "React",
      topics: ["Hooks", "Routing", "Redux"],
      deadline,
      hoursPerDay: 1.5,
      proficiency: "Beginner",
      status: "active"
    });
    console.log("Seeded React goal:", goal._id.toString());
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
