import { TUTOR_SYSTEM_PROMPT } from "../prompts/tutorPrompt.js";

const CONVERSATION_ID_PATTERN = /^[A-Za-z0-9_-]{1,100}$/;

export function isValidConversationId(id) {
  return typeof id === "string" && CONVERSATION_ID_PATTERN.test(id);
}

export function validateTutorChatRequest(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { conversationId, prompt } = body;

  if (!isValidConversationId(conversationId)) {
    return {
      valid: false,
      error: "conversationId must be 1-100 characters using letters, digits, hyphens, or underscores."
    };
  }

  if (typeof prompt !== "string" || !prompt.trim() || prompt.length > 10000) {
    return { valid: false, error: "prompt must be a non-empty string up to 10000 characters." };
  }

  return {
    valid: true,
    data: {
      conversationId,
      prompt: prompt.trim()
    }
  };
}

export function extractModelText(result) {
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

export function assembleConversationMessages(history, currentPrompt) {
  return [
    { role: "system", content: TUTOR_SYSTEM_PROMPT },
    ...history.map((m) => ({ role: m.role, content: m.content })),
    { role: "user", content: currentPrompt }
  ];
}

export async function runTutorTurn({ llm, memoryStore, conversationId, prompt }) {
  const history = memoryStore.getHistory(conversationId);
  const messages = assembleConversationMessages(history, prompt);

  const aiResult = await llm.invoke(messages);
  const answer = extractModelText(aiResult);

  if (!answer) {
    throw new Error("Model returned an empty response");
  }

  memoryStore.appendTurn(conversationId, prompt, answer);
  return answer;
}
