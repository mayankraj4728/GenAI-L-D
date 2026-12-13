import crypto from "node:crypto";
import StudyGoal from "../models/StudyGoal.js";
import StudyPlan from "../models/StudyPlan.js";
import { getChatModel } from "../services/llm.service.js";
import { extractTextFromResult, generateStudyPlan } from "../services/planner.service.js";
import { STUDY_ASSISTANT_SYSTEM_PROMPT } from "../prompts/ChatSystemPrompt.js";
import { addMessage, getHistory } from "../services/memory.service.js";
import {
  calculateAvailableHours,
  calculateInclusiveDays,
  isValidObjectId,
  validateConfirmPayload
} from "../utils/planValidation.js";

export function createAiController({
  StudyGoalModel = StudyGoal,
  StudyPlanModel = StudyPlan,
  generatePlanFn = generateStudyPlan,
  getLlmFn = getChatModel,
  nowFn = () => new Date()
} = {}) {
  return {
    async previewPlan(req, res) {
      const { goalId } = req.body ?? {};
      if (!isValidObjectId(goalId)) {
        return res.status(400).json({ error: "A valid goalId is required." });
      }

      let goal;
      try {
        goal = await StudyGoalModel.findById(goalId);
      } catch (error) {
        console.error("Preview database lookup failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch study goal." });
      }

      if (!goal) {
        return res.status(404).json({ error: "Study goal not found." });
      }

      const dayCheck = calculateInclusiveDays(goal.deadline, nowFn());
      if (!dayCheck.valid) {
        return res.status(400).json({ error: dayCheck.error });
      }

      const days = dayCheck.days;
      const availableHours = calculateAvailableHours(days, goal.hoursPerDay);
      const goalVersion = new Date(goal.updatedAt).toISOString();

      try {
        const generatedPlan = await generatePlanFn(goal, days, availableHours);
        if (typeof generatedPlan !== "string" || !generatedPlan.trim()) {
          return res.status(502).json({ error: "AI returned an empty study plan." });
        }

        return res.status(200).json({
          goalId: String(goal._id),
          days,
          availableHours,
          goalVersion,
          previewId: crypto.randomUUID(),
          generatedPlan: generatedPlan.trim()
        });
      } catch (error) {
        console.error("Preview AI generation failed:", error.message);
        return res.status(502).json({ error: "Failed to generate study plan preview." });
      }
    },

    async confirmPlan(req, res) {
      const validation = validateConfirmPayload(req.body);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      const { goalId, goalVersion, generatedPlan, previewId } = validation.data;

      let goal;
      try {
        goal = await StudyGoalModel.findById(goalId);
      } catch (error) {
        console.error("Confirm database lookup failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch study goal." });
      }

      if (!goal) {
        return res.status(404).json({ error: "Study goal not found." });
      }

      const dayCheck = calculateInclusiveDays(goal.deadline, nowFn());
      if (!dayCheck.valid) {
        return res.status(400).json({ error: dayCheck.error });
      }

      const currentVersion = new Date(goal.updatedAt).toISOString();
      if (currentVersion !== goalVersion) {
        return res.status(409).json({
          error: "Study goal was modified after preview generation. Please generate a fresh preview."
        });
      }

      try {
        if (previewId) {
          const duplicate = await StudyPlanModel.exists({ goalId: goal._id, previewId });
          if (duplicate) {
            return res.status(409).json({
              error: "This preview has already been confirmed and saved."
            });
          }
        }

        const savedPlan = await StudyPlanModel.create({
          goalId: goal._id,
          title: `AI Study Plan: ${goal.subject}`.slice(0, 120),
          generatedPlan,
          source: "ai",
          ...(previewId ? { previewId } : {}),
          tasks: []
        });

        return res.status(201).json(savedPlan);
      } catch (error) {
        console.error("Confirm plan database save failed:", error.message);
        return res.status(500).json({ error: "Failed to save study plan." });
      }
    },

    async chat(req, res) {
      const { prompt, conversationId } = req.body ?? {};
      if (typeof prompt !== "string" || !prompt.trim()) {
        return res.status(400).json({ error: "A non-empty prompt is required." });
      }

      try {
        const llm = getLlmFn();
        const history = getHistory(conversationId);
        const messages = [
          { role: "system", content: STUDY_ASSISTANT_SYSTEM_PROMPT },
          ...history,
          { role: "user", content: prompt.trim() }
        ];

        const result = await llm.invoke(messages);
        const answer = extractTextFromResult(result);

        if (!answer) {
          return res.status(502).json({ error: "AI service returned an empty response." });
        }

        addMessage(conversationId, "user", prompt.trim());
        addMessage(conversationId, "assistant", answer);

        return res.json({ response: answer });
      } catch (error) {
        console.error("LangChain chat failed:", error.message);
        return res.status(502).json({ error: "AI service failed." });
      }
    }
  };
}
