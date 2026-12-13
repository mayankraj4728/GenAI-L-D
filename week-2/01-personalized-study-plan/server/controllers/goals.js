import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import { isValidObjectId } from "../utils/planValidation.js";

function extractGoalFields(body) {
  const { subject, topics, deadline, hoursPerDay, proficiency, status } = body ?? {};
  return Object.fromEntries(
    Object.entries({ subject, topics, deadline, hoursPerDay, proficiency, status }).filter(
      ([, v]) => v !== undefined
    )
  );
}

export function createGoalsController({ StudyGoalModel = StudyGoal, StudyPlanModel = StudyPlan } = {}) {
  return {
    async listGoals(_req, res, next) {
      try {
        const goals = await StudyGoalModel.find().sort({ createdAt: -1 });
        return res.json(goals);
      } catch (err) {
        return next(err);
      }
    },

    async createGoal(req, res, next) {
      try {
        const goal = await StudyGoalModel.create(extractGoalFields(req.body));
        return res.status(201).json(goal);
      } catch (err) {
        return next(err);
      }
    },

    async updateGoal(req, res, next) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid goal ID." });
      }
      try {
        const goal = await StudyGoalModel.findByIdAndUpdate(
          req.params.id,
          extractGoalFields(req.body),
          { new: true, runValidators: true }
        );
        if (!goal) return res.status(404).json({ error: "Goal not found" });
        return res.json(goal);
      } catch (err) {
        return next(err);
      }
    },

    async deleteGoal(req, res, next) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid goal ID." });
      }
      try {
        if (await StudyPlanModel.exists({ goalId: req.params.id })) {
          return res.status(409).json({ error: "Delete associated plans first" });
        }
        const goal = await StudyGoalModel.findByIdAndDelete(req.params.id);
        if (!goal) return res.status(404).json({ error: "Goal not found" });
        return res.status(204).end();
      } catch (err) {
        return next(err);
      }
    }
  };
}
