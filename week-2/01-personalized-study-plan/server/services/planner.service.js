import { getChatModel } from "./llm.service.js";
import {
  STUDY_PLANNER_SYSTEM_PROMPT,
  buildStudyPlannerPrompt
} from "../prompts/GoalPrompt.js";

export function extractTextFromResult(result) {
  if (!result) return "";
  if (typeof result.text === "string" && result.text.trim()) {
    return result.text.trim();
  }
  if (typeof result.content === "string") {
    return result.content.trim();
  }
  if (Array.isArray(result.content)) {
    return result.content
      .map((part) => {
        if (typeof part === "string") return part;
        if (part && typeof part === "object" && typeof part.text === "string") {
          return part.text;
        }
        return "";
      })
      .join("")
      .trim();
  }
  return "";
}

export async function generateStudyPlan(goal, days, availableHours, llmClient = null) {
  const llm = llmClient || getChatModel();
  const prompt = buildStudyPlannerPrompt(goal, days, availableHours);

  const messages = [
    { role: "system", content: STUDY_PLANNER_SYSTEM_PROMPT },
    { role: "user", content: prompt }
  ];

  const result = await llm.invoke(messages);
  const generatedPlan = extractTextFromResult(result);

  if (!generatedPlan) {
    throw new Error("AI returned an empty study plan");
  }

  return generatedPlan;
}
