import StudyPlan from "../models/StudyPlan.js";
import StudyGoal from "../models/StudyGoal.js";
import { isValidObjectId } from "../utils/planValidation.js";

export function createPlansController({ StudyPlanModel = StudyPlan, StudyGoalModel = StudyGoal } = {}) {
  return {
    async listPlans(_req, res, next) {
      try {
        const plans = await StudyPlanModel.find().populate("goalId", "subject").sort({ createdAt: -1 });
        return res.json(plans);
      } catch (err) {
        return next(err);
      }
    },

    async getPlan(req, res, next) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid plan ID." });
      }
      try {
        const plan = await StudyPlanModel.findById(req.params.id).populate("goalId", "subject");
        if (!plan) return res.status(404).json({ error: "Plan not found" });
        return res.json(plan);
      } catch (err) {
        return next(err);
      }
    },

    async createPlan(req, res, next) {
      const { goalId, title, generatedPlan, tasks = [] } = req.body ?? {};
      if (!isValidObjectId(goalId)) {
        return res.status(400).json({ error: "Invalid goal ID." });
      }
      try {
        if (!(await StudyGoalModel.exists({ _id: goalId }))) {
          return res.status(404).json({ error: "Goal not found" });
        }
        const created = await StudyPlanModel.create({
          goalId,
          title,
          generatedPlan,
          tasks,
          source: "manual"
        });
        return res.status(201).json(created);
      } catch (err) {
        return next(err);
      }
    },

    async updatePlan(req, res, next) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid plan ID." });
      }
      try {
        const { title, generatedPlan, tasks } = req.body ?? {};
        const updates = Object.fromEntries(
          Object.entries({ title, generatedPlan, tasks }).filter(([, v]) => v !== undefined)
        );
        const plan = await StudyPlanModel.findByIdAndUpdate(req.params.id, updates, {
          new: true,
          runValidators: true
        });
        if (!plan) return res.status(404).json({ error: "Plan not found" });
        return res.json(plan);
      } catch (err) {
        return next(err);
      }
    },

    async deletePlan(req, res, next) {
      if (!isValidObjectId(req.params.id)) {
        return res.status(400).json({ error: "Invalid plan ID." });
      }
      try {
        if (!(await StudyPlanModel.findByIdAndDelete(req.params.id))) {
          return res.status(404).json({ error: "Plan not found" });
        }
        return res.status(204).end();
      } catch (err) {
        return next(err);
      }
    }
  };
}
