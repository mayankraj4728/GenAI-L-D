import InterviewProfile from "../models/InterviewProfile.js";
import PracticeSet from "../models/PracticeSet.js";
import AnswerReview from "../models/AnswerReview.js";
import { isValidObjectId, validateProfilePayload } from "../utils/validation.js";

export function createProfilesController({
  InterviewProfileModel = InterviewProfile,
  PracticeSetModel = PracticeSet,
  AnswerReviewModel = AnswerReview
} = {}) {
  return {
    async listProfiles(_req, res) {
      try {
        const profiles = await InterviewProfileModel.find().sort({ createdAt: -1 });
        return res.json(profiles);
      } catch (error) {
        console.error("List profiles failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch interview profiles." });
      }
    },

    async createProfile(req, res) {
      const validation = validateProfilePayload(req.body);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      try {
        const profile = await InterviewProfileModel.create(validation.data);
        return res.status(201).json(profile);
      } catch (error) {
        console.error("Create profile failed:", error.message);
        return res.status(500).json({ error: "Failed to create interview profile." });
      }
    },

    async listProfileReviews(req, res) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid profile ID." });
      }

      try {
        const exists = await InterviewProfileModel.exists({ _id: req.params.id });
        if (!exists) {
          return res.status(404).json({ error: "Interview profile not found." });
        }
        const reviews = await AnswerReviewModel.find({ profileId: req.params.id }).sort({
          createdAt: -1
        });
        return res.json(reviews);
      } catch (error) {
        console.error("List profile reviews failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch answer reviews." });
      }
    },

    async listProfilePracticeSets(req, res) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid profile ID." });
      }

      try {
        const exists = await InterviewProfileModel.exists({ _id: req.params.id });
        if (!exists) {
          return res.status(404).json({ error: "Interview profile not found." });
        }
        const sets = await PracticeSetModel.find({ profileId: req.params.id }).sort({
          createdAt: -1
        });
        return res.json(sets);
      } catch (error) {
        console.error("List practice sets failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch practice sets." });
      }
    }
  };
}
