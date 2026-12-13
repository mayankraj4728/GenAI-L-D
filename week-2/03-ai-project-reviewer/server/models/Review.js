import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    submissionId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Submission",
      required: true
    },
    draftFeedback: { type: String, required: true, maxlength: 50000 },
    finalFeedback: { type: String, default: "", maxlength: 50000 },
    status: { type: String, enum: ["draft", "approved"], default: "draft" },
    approvedAt: { type: Date }
  },
  { timestamps: true }
);

export default mongoose.model("Review", schema);
