import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    profileId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "InterviewProfile",
      required: true
    },
    question: { type: String, required: true, trim: true, maxlength: 2000 },
    answer: { type: String, required: true, trim: true, maxlength: 20000 },
    rubricType: {
      type: String,
      enum: ["conceptual", "coding"],
      default: "conceptual"
    },
    feedback: { type: String, required: true, maxlength: 50000 }
  },
  { timestamps: true }
);

export default mongoose.model("AnswerReview", schema);
