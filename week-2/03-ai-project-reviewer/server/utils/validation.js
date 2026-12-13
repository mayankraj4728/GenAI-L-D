import mongoose from "mongoose";

export const MAX_FEEDBACK_LENGTH = 50000;

export function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

export function validateRubricPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { title, criteria, assignmentInstructions } = body;

  if (typeof title !== "string" || !title.trim() || title.trim().length > 150) {
    return { valid: false, error: "title must be a non-empty string up to 150 characters." };
  }

  if (
    typeof assignmentInstructions !== "string" ||
    !assignmentInstructions.trim() ||
    assignmentInstructions.length > 5000
  ) {
    return {
      valid: false,
      error: "assignmentInstructions must be a non-empty string up to 5000 characters."
    };
  }

  if (!Array.isArray(criteria) || criteria.length === 0) {
    return { valid: false, error: "criteria must be a non-empty array." };
  }

  const cleanCriteria = [];
  for (const item of criteria) {
    if (
      !item ||
      typeof item !== "object" ||
      typeof item.name !== "string" ||
      !item.name.trim() ||
      item.name.trim().length > 120 ||
      typeof item.description !== "string" ||
      !item.description.trim() ||
      item.description.trim().length > 1000
    ) {
      return {
        valid: false,
        error: "Each criterion must include non-empty name and description strings."
      };
    }
    cleanCriteria.push({
      name: item.name.trim(),
      description: item.description.trim()
    });
  }

  return {
    valid: true,
    data: {
      title: title.trim(),
      assignmentInstructions: assignmentInstructions.trim(),
      criteria: cleanCriteria
    }
  };
}

export function validateSubmissionPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { rubricId, projectName, summary, codeExcerpt = "" } = body;

  if (!isValidObjectId(rubricId)) {
    return { valid: false, error: "A valid rubricId is required." };
  }

  if (typeof projectName !== "string" || !projectName.trim() || projectName.trim().length > 150) {
    return { valid: false, error: "projectName must be a non-empty string up to 150 characters." };
  }

  if (typeof summary !== "string" || !summary.trim() || summary.length > 10000) {
    return { valid: false, error: "summary must be a non-empty string up to 10000 characters." };
  }

  if (typeof codeExcerpt !== "string" || codeExcerpt.length > 20000) {
    return { valid: false, error: "codeExcerpt must be a string up to 20000 characters." };
  }

  return {
    valid: true,
    data: {
      rubricId,
      projectName: projectName.trim(),
      summary: summary.trim(),
      codeExcerpt: codeExcerpt.trim()
    }
  };
}

export function validateApprovalPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { finalFeedback } = body;
  if (typeof finalFeedback !== "string" || !finalFeedback.trim()) {
    return { valid: false, error: "finalFeedback must be a non-empty string." };
  }

  if (finalFeedback.length > MAX_FEEDBACK_LENGTH) {
    return {
      valid: false,
      error: `finalFeedback cannot exceed ${MAX_FEEDBACK_LENGTH} characters.`
    };
  }

  return {
    valid: true,
    data: { finalFeedback: finalFeedback.trim() }
  };
}
