import mongoose from "mongoose";

export const EXPERIENCE_LEVELS = ["Beginner", "Intermediate", "Advanced"];
export const RUBRIC_TYPES = ["conceptual", "coding"];

export function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

export function validateProfilePayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { role, experienceLevel, topics } = body;
  if (typeof role !== "string" || !role.trim() || role.trim().length > 120) {
    return { valid: false, error: "role must be a non-empty string up to 120 characters." };
  }

  if (!EXPERIENCE_LEVELS.includes(experienceLevel)) {
    return {
      valid: false,
      error: `experienceLevel must be one of: ${EXPERIENCE_LEVELS.join(", ")}.`
    };
  }

  if (!Array.isArray(topics) || topics.length === 0) {
    return { valid: false, error: "topics must be a non-empty array of strings." };
  }

  const cleanTopics = [];
  for (const topic of topics) {
    if (typeof topic !== "string" || !topic.trim()) {
      return { valid: false, error: "Every topic must be a non-empty string." };
    }
    cleanTopics.push(topic.trim());
  }

  return {
    valid: true,
    data: {
      role: role.trim(),
      experienceLevel,
      topics: cleanTopics
    }
  };
}

export function validateGeneratePayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { profileId, questionCount, rubricType = "conceptual" } = body;

  if (!isValidObjectId(profileId)) {
    return { valid: false, error: "A valid profileId is required." };
  }

  if (!Number.isInteger(questionCount) || questionCount < 1 || questionCount > 10) {
    return { valid: false, error: "questionCount must be an integer between 1 and 10." };
  }

  if (!RUBRIC_TYPES.includes(rubricType)) {
    return { valid: false, error: `rubricType must be one of: ${RUBRIC_TYPES.join(", ")}.` };
  }

  return {
    valid: true,
    data: { profileId, questionCount, rubricType }
  };
}

export function validateReviewPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { profileId, question, answer, rubricType = "conceptual" } = body;

  if (!isValidObjectId(profileId)) {
    return { valid: false, error: "A valid profileId is required." };
  }

  if (typeof question !== "string" || !question.trim() || question.length > 2000) {
    return { valid: false, error: "question must be a non-empty string up to 2000 characters." };
  }

  if (typeof answer !== "string" || !answer.trim() || answer.length > 20000) {
    return { valid: false, error: "answer must be a non-empty string up to 20000 characters." };
  }

  if (!RUBRIC_TYPES.includes(rubricType)) {
    return { valid: false, error: `rubricType must be one of: ${RUBRIC_TYPES.join(", ")}.` };
  }

  return {
    valid: true,
    data: {
      profileId,
      question: question.trim(),
      answer: answer.trim(),
      rubricType
    }
  };
}
