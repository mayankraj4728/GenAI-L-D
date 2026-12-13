import Rubric from "../models/Rubric.js";
import { validateRubricPayload } from "../utils/validation.js";

export function createRubricsController({ RubricModel = Rubric } = {}) {
  return {
    async listRubrics(_req, res) {
      try {
        const rubrics = await RubricModel.find().sort({ createdAt: -1 });
        return res.json(rubrics);
      } catch (error) {
        console.error("List rubrics failed:", error.message);
        return res.status(500).json({ error: "Failed to fetch rubrics." });
      }
    },

    async createRubric(req, res) {
      const validation = validateRubricPayload(req.body);
      if (!validation.valid) {
        return res.status(400).json({ error: validation.error });
      }

      try {
        const rubric = await RubricModel.create(validation.data);
        return res.status(201).json(rubric);
      } catch (error) {
        console.error("Create rubric failed:", error.message);
        return res.status(500).json({ error: "Failed to create rubric." });
      }
    }
  };
}
