import { getChatModel } from "./llm.service.js";
import { REVIEWER_SYSTEM_PROMPT, buildReviewerPrompt } from "../prompts/reviewerPrompt.js";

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

export async function generateDraftReview(rubric, submission, llmClient = null) {
  const llm = llmClient || getChatModel();
  const prompt = buildReviewerPrompt(rubric, submission);

  const result = await llm.invoke([
    { role: "system", content: REVIEWER_SYSTEM_PROMPT },
    { role: "user", content: prompt }
  ]);

  const draftFeedback = extractTextFromResult(result);
  if (!draftFeedback) {
    throw new Error("AI returned an empty draft review");
  }

  return draftFeedback;
}
