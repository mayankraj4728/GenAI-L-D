import test from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { createApp } from "../app.js";
import {
  calculateAvailableHours,
  calculateInclusiveDays,
  validateConfirmPayload
} from "../utils/planValidation.js";

function createInMemoryStores(initialGoals = []) {
  const goals = new Map(initialGoals.map((g) => [String(g._id), { ...g }]));
  const plans = [];

  const StudyGoalModel = {
    async findById(id) {
      return goals.get(String(id)) || null;
    },
    async exists(query) {
      return goals.has(String(query._id));
    }
  };

  const StudyPlanModel = {
    async find() {
      return plans;
    },
    async exists(query) {
      return plans.some(
        (p) => String(p.goalId) === String(query.goalId) && p.previewId === query.previewId
      );
    },
    async create(doc) {
      const saved = {
        _id: new mongoose.Types.ObjectId(),
        createdAt: new Date(),
        updatedAt: new Date(),
        ...doc
      };
      plans.push(saved);
      return saved;
    }
  };

  return { goals, plans, StudyGoalModel, StudyPlanModel };
}

async function startServer(deps) {
  const app = createApp(deps);
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  return {
    baseUrl: `http://127.0.0.1:${server.address().port}`,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

test("calculateInclusiveDays handles today, +4 days, past, and >30 days in UTC", () => {
  const ref = new Date("2026-12-14T10:30:00.000Z");

  const todayResult = calculateInclusiveDays("2026-12-14T23:00:00.000Z", ref);
  assert.deepEqual(todayResult, { valid: true, days: 1 });

  const fourDaysLater = calculateInclusiveDays("2026-12-18T00:00:00.000Z", ref);
  assert.deepEqual(fourDaysLater, { valid: true, days: 5 });
  assert.equal(calculateAvailableHours(5, 1.5), 7.5);

  const pastResult = calculateInclusiveDays("2026-12-13T00:00:00.000Z", ref);
  assert.equal(pastResult.valid, false);

  const over30Result = calculateInclusiveDays("2027-01-20T00:00:00.000Z", ref);
  assert.equal(over30Result.valid, false);
});

test("validateConfirmPayload enforces ObjectId, goalVersion, and 50000 character cap", () => {
  assert.equal(validateConfirmPayload(null).valid, false);
  assert.equal(validateConfirmPayload({ goalId: "bad" }).valid, false);

  const id = new mongoose.Types.ObjectId().toString();
  assert.equal(
    validateConfirmPayload({
      goalId: id,
      goalVersion: "2026-12-14T00:00:00.000Z",
      generatedPlan: "   "
    }).valid,
    false
  );
  assert.equal(
    validateConfirmPayload({
      goalId: id,
      goalVersion: "2026-12-14T00:00:00.000Z",
      generatedPlan: "a".repeat(50001)
    }).valid,
    false
  );
});

test("POST /api/plans/preview and /confirm handle preview, stale version 409, duplicate previewId 409, and 502", async () => {
  const refNow = new Date("2026-12-14T08:00:00.000Z");
  const goalId = new mongoose.Types.ObjectId();
  const pastGoalId = new mongoose.Types.ObjectId();
  const missingId = new mongoose.Types.ObjectId();

  const { goals, plans, StudyGoalModel, StudyPlanModel } = createInMemoryStores([
    {
      _id: goalId,
      subject: "React",
      topics: ["Hooks", "Routing", "Redux"],
      deadline: new Date("2026-12-18T00:00:00.000Z"),
      hoursPerDay: 1.5,
      proficiency: "Beginner",
      updatedAt: new Date("2026-12-14T01:00:00.000Z")
    },
    {
      _id: pastGoalId,
      subject: "Old Goal",
      topics: ["Basics"],
      deadline: new Date("2026-12-10T00:00:00.000Z"),
      hoursPerDay: 2,
      proficiency: "Beginner",
      updatedAt: new Date("2026-12-01T00:00:00.000Z")
    }
  ]);

  let generateCalls = 0;
  const { baseUrl, close } = await startServer({
    StudyGoalModel,
    StudyPlanModel,
    nowFn: () => refNow,
    generatePlanFn: async (goal, days, availableHours) => {
      generateCalls += 1;
      assert.equal(days, 5);
      assert.equal(availableHours, 7.5);
      return `Day 1: ${goal.topics[0]} (1.5h)\nDay 2-5: Practice and revision.`;
    }
  });

  try {
    const badIdRes = await fetch(`${baseUrl}/api/plans/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId: "invalid-id" })
    });
    assert.equal(badIdRes.status, 400);

    const notFoundRes = await fetch(`${baseUrl}/api/plans/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId: missingId.toString() })
    });
    assert.equal(notFoundRes.status, 404);

    const pastRes = await fetch(`${baseUrl}/api/plans/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId: pastGoalId.toString() })
    });
    assert.equal(pastRes.status, 400);
    assert.equal(generateCalls, 0);

    const previewRes = await fetch(`${baseUrl}/api/plans/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId: goalId.toString() })
    });
    assert.equal(previewRes.status, 200);
    const preview = await previewRes.json();
    assert.equal(preview.days, 5);
    assert.equal(preview.availableHours, 7.5);
    assert.equal(preview.goalVersion, "2026-12-14T01:00:00.000Z");
    assert.equal(plans.length, 0);

    const confirmRes = await fetch(`${baseUrl}/api/plans/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        goalId: preview.goalId,
        goalVersion: preview.goalVersion,
        previewId: preview.previewId,
        generatedPlan: preview.generatedPlan
      })
    });
    assert.equal(confirmRes.status, 201);
    const saved = await confirmRes.json();
    assert.equal(saved.source, "ai");
    assert.equal(plans.length, 1);
    assert.equal(generateCalls, 1);

    const dupRes = await fetch(`${baseUrl}/api/plans/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        goalId: preview.goalId,
        goalVersion: preview.goalVersion,
        previewId: preview.previewId,
        generatedPlan: preview.generatedPlan
      })
    });
    assert.equal(dupRes.status, 409);

    goals.get(goalId.toString()).updatedAt = new Date("2026-12-14T02:00:00.000Z");
    const staleRes = await fetch(`${baseUrl}/api/plans/confirm`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        goalId: preview.goalId,
        goalVersion: preview.goalVersion,
        generatedPlan: preview.generatedPlan
      })
    });
    assert.equal(staleRes.status, 409);
  } finally {
    await close();
  }

  const failingServer = await startServer({
    StudyGoalModel,
    StudyPlanModel,
    nowFn: () => refNow,
    generatePlanFn: async () => "   "
  });
  try {
    const emptyAiRes = await fetch(`${failingServer.baseUrl}/api/plans/preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ goalId: goalId.toString() })
    });
    assert.equal(emptyAiRes.status, 502);
    assert.equal(plans.length, 1);
  } finally {
    await failingServer.close();
  }
});
