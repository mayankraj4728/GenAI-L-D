import mongoose from "mongoose";

const criterionSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true, trim: true, maxlength: 1000 }
  },
  { _id: false }
);

const schema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 150 },
    criteria: {
      type: [criterionSchema],
      validate: (v) => Array.isArray(v) && v.length > 0
    },
    assignmentInstructions: { type: String, required: true, trim: true, maxlength: 5000 }
  },
  { timestamps: true }
);

export default mongoose.model("Rubric", schema);
