import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import { isValidObjectId, validateSubmissionPayload } from "../utils/validation.js";

export function createSubmissionsController({
  RubricModel = Rubric,
  SubmissionModel = Submission
} = {}) {
  return {
    async listSubmissions(_req, res) {
      try {
        const submissions = await SubmissionModel.find()
          .populate("rubricId", "title criteria assignmentInstructions")
          .sort({ createdAt: -1 });
        return res.json(submissions);
      } catch (error) {
        console.error("List submissions failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch submissions." });
      }
    },

    async createSubmission(req, res) {
      const validation = validateSubmissionPayload(req.body);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      const { rubricId, projectName, summary, codeExcerpt } = validation.data;

      try {
        const rubricExists = await RubricModel.exists({ _id: rubricId });
        if (!rubricExists) {
          return res.status(404).json({ error: "Referenced rubric not found." });
        }

        const submission = await SubmissionModel.create({
          rubricId,
          projectName,
          summary,
          codeExcerpt,
          status: "pending"
        });
        return res.status(201).json(submission);
      } catch (error) {
        console.error("Create submission failed:", error.message);
        return res.status(500).json({ error: "Failed to create submission." });
      }
    },

    async getSubmission(req, res) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid submission ID." });
      }
      try {
        const submission = await SubmissionModel.findById(req.params.id).populate(
          "rubricId",
          "title criteria assignmentInstructions"
        );
        if (!submission) {
          return res.status(404).json({ error: "Submission not found." });
        }
        return res.json(submission);
      } catch (error) {
        console.error("Get submission failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch submission." });
      }
    }
  };
}
