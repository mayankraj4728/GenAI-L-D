import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    role: { type: String, required: true, trim: true, maxlength: 120 },
    experienceLevel: {
      type: String,
      enum: ["Beginner", "Intermediate", "Advanced"],
      required: true
    },
    topics: {
      type: [String],
      validate: (v) =>
        Array.isArray(v) &&
        v.length > 0 &&
        v.every((item) => typeof item === "string" && item.trim().length > 0)
    }
  },
  { timestamps: true }
);

export default mongoose.model("InterviewProfile", schema);
