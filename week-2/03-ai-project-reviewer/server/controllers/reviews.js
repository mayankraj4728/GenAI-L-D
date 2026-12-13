import Rubric from "../models/Rubric.js";
import Submission from "../models/Submission.js";
import Review from "../models/Review.js";
import { generateDraftReview } from "../services/reviewer.service.js";
import { isValidObjectId, validateApprovalPayload } from "../utils/validation.js";

export function createReviewsController({
  RubricModel = Rubric,
  SubmissionModel = Submission,
  ReviewModel = Review,
  generateDraftFn = generateDraftReview
} = {}) {
  return {
    async listSubmissionReviews(req, res) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid submission ID." });
      }

      try {
        const submissionExists = await SubmissionModel.exists({ _id: req.params.id });
        if (!submissionExists) {
          return res.status(404).json({ error: "Submission not found." });
        }
        const reviews = await ReviewModel.find({ submissionId: req.params.id }).sort({
          createdAt: -1
        });
        return res.json(reviews);
      } catch (error) {
        console.error("List submission reviews failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch reviews." });
      }
    },

    async generateReview(req, res) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid submission ID." });
      }

      let submission;
      let rubric;
      try {
        submission = await SubmissionModel.findById(req.params.id);
        if (!submission) {
          return res.status(404).json({ error: "Submission not found." });
        }
        rubric = await RubricModel.findById(submission.rubricId);
        if (!rubric) {
          return res.status(404).json({ error: "Rubric for submission not found." });
        }
      } catch (error) {
        console.error("Review lookup failed:", error.message);
        return res.status(500).json({ error: "Failed to load submission or rubric." });
      }

      let draftFeedback;
      try {
        draftFeedback = await generateDraftFn(rubric, submission);
        if (typeof draftFeedback !== "string" || !draftFeedback.trim()) {
          return res.status(502).json({ error: "AI returned an empty draft review." });
        }
      } catch (error) {
        console.error("AI draft review generation failed:", error.message);
        return res.status(502).json({ error: "Failed to generate AI draft review." });
      }

      try {
        const review = await ReviewModel.create({
          submissionId: submission._id,
          draftFeedback: draftFeedback.trim(),
          finalFeedback: "",
          status: "draft"
        });
        return res.status(201).json(review);
      } catch (error) {
        console.error("Save draft review failed:", error.message);
        return res.status(500).json({ error: "Failed to save draft review." });
      }
    },

    async approveReview(req, res) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid review ID." });
      }

      const validation = validateApprovalPayload(req.body);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      try {
        const review = await ReviewModel.findById(req.params.id);
        if (!review) {
          return res.status(404).json({ error: "Review not found." });
        }

        if (review.status === "approved") {
          return res.status(409).json({ error: "Review has already been approved." });
        }

        review.finalFeedback = validation.data.finalFeedback;
        review.status = "approved";
        review.approvedAt = new Date();
        await review.save();

        await SubmissionModel.findByIdAndUpdate(review.submissionId, { status: "reviewed" });

        return res.status(200).json(review);
      } catch (error) {
        console.error("Approve review failed:", error.message);
        return res.status(500).json({ error: "Failed to approve review." });
      }
    }
  };
}
