import mongoose from "mongoose";

export const MAX_PLAN_DAYS = 30;
export const MAX_PLAN_LENGTH = 50000;

export function isValidObjectId(id) {
  return typeof id === "string" && mongoose.Types.ObjectId.isValid(id);
}

export function calculateInclusiveDays(deadlineInput, referenceDate = new Date()) {
  const today = new Date(referenceDate);
  today.setUTCHours(0, 0, 0, 0);

  const deadline = new Date(deadlineInput);
  if (Number.isNaN(deadline.getTime())) {
    return { valid: false, error: "Goal deadline is invalid." };
  }
  deadline.setUTCHours(0, 0, 0, 0);

  const days = Math.round((deadline.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)) + 1;

  if (days <= 0) {
    return { valid: false, error: "Study goal deadline has already passed." };
  }

  if (days > MAX_PLAN_DAYS) {
    return { valid: false, error: `AI plans currently support up to ${MAX_PLAN_DAYS} days.` };
  }

  return { valid: true, days };
}

export function calculateAvailableHours(days, hoursPerDay) {
  return Number((days * hoursPerDay).toFixed(2));
}

export function validateConfirmPayload(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return { valid: false, error: "Request body must be a JSON object." };
  }

  const { goalId, goalVersion, generatedPlan, previewId } = body;

  if (!isValidObjectId(goalId)) {
    return { valid: false, error: "A valid goalId is required." };
  }

  if (typeof goalVersion !== "string" || !goalVersion.trim()) {
    return { valid: false, error: "goalVersion from the preview is required." };
  }

  if (typeof generatedPlan !== "string" || !generatedPlan.trim()) {
    return { valid: false, error: "generatedPlan must be a non-empty string." };
  }

  if (generatedPlan.length > MAX_PLAN_LENGTH) {
    return {
      valid: false,
      error: `generatedPlan cannot exceed ${MAX_PLAN_LENGTH} characters.`
    };
  }

  if (previewId !== undefined && (typeof previewId !== "string" || !previewId.trim() || previewId.length > 100)) {
    return { valid: false, error: "previewId must be a valid non-empty string up to 100 characters." };
  }

  return {
    valid: true,
    data: {
      goalId,
      goalVersion: goalVersion.trim(),
      generatedPlan: generatedPlan.trim(),
      previewId: previewId ? previewId.trim() : undefined
    }
  };
}
