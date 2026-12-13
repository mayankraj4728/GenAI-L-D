import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    _id: { type: String, required: true, trim: true, maxlength: 100 },
    title: { type: String, required: true, trim: true, maxlength: 100 }
  },
  { timestamps: true }
);

export default mongoose.model("Conversation", schema);
