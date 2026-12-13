import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "./config/db.js";
import InterviewProfile from "./models/InterviewProfile.js";

const SEED_PROFILES = [
  {
    role: "Frontend Developer",
    experienceLevel: "Intermediate",
    topics: ["JavaScript", "React", "browser APIs"]
  },
  {
    role: "Backend Engineer",
    experienceLevel: "Beginner",
    topics: ["Node.js", "Express", "MongoDB"]
  }
];

async function seed() {
  await connectDB();

  for (const entry of SEED_PROFILES) {
    const existing = await InterviewProfile.findOne({
      role: entry.role,
      experienceLevel: entry.experienceLevel
    });
    if (!existing) {
      const created = await InterviewProfile.create(entry);
      console.log("Seeded profile:", created.role, created._id.toString());
    } else {
      console.log("Profile already exists:", existing.role, existing._id.toString());
    }
  }

  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed:", err.message);
  process.exit(1);
});
