import InterviewProfile from "../models/InterviewProfile.js";
import PracticeSet from "../models/PracticeSet.js";
import AnswerReview from "../models/AnswerReview.js";
import {
  evaluateCandidateAnswer,
  generatePracticeQuestions
} from "../services/interview.service.js";
import { validateGeneratePayload, validateReviewPayload } from "../utils/validation.js";

export function createPracticeController({
  InterviewProfileModel = InterviewProfile,
  PracticeSetModel = PracticeSet,
  AnswerReviewModel = AnswerReview,
  generateQuestionsFn = generatePracticeQuestions,
  evaluateAnswerFn = evaluateCandidateAnswer
} = {}) {
  return {
    async generateSet(req, res) {
      const validation = validateGeneratePayload(req.body);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      const { profileId, questionCount, rubricType } = validation.data;

      let profile;
      try {
        profile = await InterviewProfileModel.findById(profileId);
      } catch (error) {
        console.error("Profile lookup failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch interview profile." });
      }

      if (!profile) {
        return res.status(404).json({ error: "Interview profile not found." });
      }

      let questionsText;
      try {
        questionsText = await generateQuestionsFn(profile, questionCount, rubricType);
        if (typeof questionsText !== "string" || !questionsText.trim()) {
          return res.status(502).json({ error: "AI returned empty interview questions." });
        }
      } catch (error) {
        console.error("Question generation failed:", error.message);
        return res.status(502).json({ error: "Failed to generate interview questions." });
      }

      try {
        const savedSet = await PracticeSetModel.create({
          profileId: profile._id,
          questionCount,
          rubricType,
          questionsText: questionsText.trim()
        });
        return res.status(201).json(savedSet);
      } catch (error) {
        console.error("Save practice set failed:", error.message);
        return res.status(500).json({ error: "Failed to save practice set." });
      }
    },

    async reviewAnswer(req, res) {
      const validation = validateReviewPayload(req.body);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      const { profileId, question, answer, rubricType } = validation.data;

      let profile;
      try {
        profile = await InterviewProfileModel.findById(profileId);
      } catch (error) {
        console.error("Profile lookup failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch interview profile." });
      }

      if (!profile) {
        return res.status(404).json({ error: "Interview profile not found." });
      }

      let feedback;
      try {
        feedback = await evaluateAnswerFn(profile, { question, answer, rubricType });
        if (typeof feedback !== "string" || !feedback.trim()) {
          return res.status(502).json({ error: "AI returned empty evaluation feedback." });
        }
      } catch (error) {
        console.error("Answer evaluation failed:", error.message);
        return res.status(502).json({ error: "Failed to evaluate interview answer." });
      }

      try {
        const savedReview = await AnswerReviewModel.create({
          profileId: profile._id,
          question,
          answer,
          rubricType,
          feedback: feedback.trim()
        });
        return res.status(201).json(savedReview);
      } catch (error) {
        console.error("Save answer review failed:", error.message);
        return res.status(500).json({ error: "Failed to save answer review." });
      }
    }
  };
}
