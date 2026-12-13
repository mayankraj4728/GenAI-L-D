import { getChatModel } from "./llm.service.js";
import {
  INTERVIEWER_SYSTEM_PROMPT,
  buildInterviewerPrompt
} from "../prompts/interviewerPrompt.js";
import {
  EVALUATOR_SYSTEM_PROMPT,
  buildEvaluatorPrompt
} from "../prompts/evaluatorPrompt.js";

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

export async function generatePracticeQuestions(
  profile,
  questionCount,
  rubricType = "conceptual",
  llmClient = null
) {
  const llm = llmClient || getChatModel();
  const prompt = buildInterviewerPrompt(profile, questionCount, rubricType);

  const result = await llm.invoke([
    { role: "system", content: INTERVIEWER_SYSTEM_PROMPT },
    { role: "user", content: prompt }
  ]);

  const questionsText = extractTextFromResult(result);
  if (!questionsText) {
    throw new Error("AI returned an empty question set");
  }

  return questionsText;
}

export async function evaluateCandidateAnswer(
  profile,
  { question, answer, rubricType = "conceptual" },
  llmClient = null
) {
  const llm = llmClient || getChatModel();
  const prompt = buildEvaluatorPrompt(profile, { question, answer, rubricType });

  const result = await llm.invoke([
    { role: "system", content: EVALUATOR_SYSTEM_PROMPT },
    { role: "user", content: prompt }
  ]);

  const feedback = extractTextFromResult(result);
  if (!feedback) {
    throw new Error("AI returned empty evaluation feedback");
  }

  return feedback;
}
