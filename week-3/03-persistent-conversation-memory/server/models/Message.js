import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    conversationId: { type: String, required: true, trim: true, maxlength: 100 },
    role: { type: String, enum: ["user", "assistant"], required: true },
    content: { type: String, required: true, maxlength: 50000 }
  },
  { timestamps: true }
);

schema.index({ conversationId: 1, createdAt: 1, _id: 1 });

export default mongoose.model("Message", schema);
