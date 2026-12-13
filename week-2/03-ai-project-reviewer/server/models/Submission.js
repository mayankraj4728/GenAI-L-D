import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    rubricId: { type: mongoose.Schema.Types.ObjectId, ref: "Rubric", required: true },
    projectName: { type: String, required: true, trim: true, maxlength: 150 },
    summary: { type: String, required: true, trim: true, maxlength: 10000 },
    codeExcerpt: { type: String, default: "", maxlength: 20000 },
    status: { type: String, enum: ["pending", "reviewed"], default: "pending" }
  },
  { timestamps: true }
);

export default mongoose.model("Submission", schema);
