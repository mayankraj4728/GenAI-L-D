import test from "node:test";
import assert from "node:assert/strict";
import { createApp } from "../src/app.js";
import {
  INITIAL_EXPENSES,
  MONTHLY_BUDGET,
  calculateBudgetStatus,
  calculateCategoryExpenses,
  calculateExpenseBreakdown,
  calculateTotalExpenses,
  createExpenseStore
} from "../src/data/expenseData.js";
import { createExpenseTools, requestAuthStorage } from "../src/tools/expenseTools.js";

async function startTestServer(mockAgent) {
  const app = createApp({ agent: mockAgent });
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const { port } = server.address();
  return {
    baseUrl: `http://127.0.0.1:${port}`,
    close: () => new Promise((resolve) => server.close(resolve))
  };
}

test("deterministic expense calculations match reference values", () => {
  assert.equal(calculateTotalExpenses(INITIAL_EXPENSES).totalExpenses, 13500);
  assert.equal(calculateCategoryExpenses(INITIAL_EXPENSES, "Food").totalAmount, 2200);
  assert.equal(calculateCategoryExpenses(INITIAL_EXPENSES, "Travel").totalAmount, 1800);
  assert.equal(calculateCategoryExpenses(INITIAL_EXPENSES, "Shopping").totalAmount, 5500);
  assert.equal(calculateCategoryExpenses(INITIAL_EXPENSES, "Entertainment").totalAmount, 2200);
  assert.equal(calculateCategoryExpenses(INITIAL_EXPENSES, "Utilities").totalAmount, 1800);

  const unknown = calculateCategoryExpenses(INITIAL_EXPENSES, "rent");
  assert.equal(unknown.found, false);

  const breakdown = calculateExpenseBreakdown(INITIAL_EXPENSES);
  assert.equal(breakdown.highestCategory.category, "shopping");
  assert.equal(breakdown.highestCategory.amount, 5500);

  const budget = calculateBudgetStatus(INITIAL_EXPENSES, MONTHLY_BUDGET);
  assert.equal(budget.remainingBudget, 6500);

  const proposed = calculateBudgetStatus(INITIAL_EXPENSES, MONTHLY_BUDGET, 8000);
  assert.equal(proposed.canAffordProposedSpend, false);
  assert.equal(proposed.exceedsBudgetBy, 1500);
});

test("all five expense tools validate Zod schemas and enforce write authorization", async () => {
  const store = createExpenseStore();
  const [totalTool, categoryTool, breakdownTool, budgetTool, addTool] = createExpenseTools(store);

  assert.equal(JSON.parse(await totalTool.invoke({})).totalExpenses, 13500);
  assert.equal(JSON.parse(await categoryTool.invoke({ category: "food" })).totalAmount, 2200);
  assert.equal(JSON.parse(await breakdownTool.invoke({})).highestCategory.category, "shopping");
  assert.equal(
    JSON.parse(await budgetTool.invoke({ proposedSpend: 8000 })).exceedsBudgetBy,
    1500
  );

  // Without authorization, add_expense must deny write and not mutate store
  const denied = JSON.parse(await addTool.invoke({ category: "books", amount: 500 }));
  assert.equal(denied.added, false);
  assert.equal(store.getExpenses().length, 10);

  // With authorization, add_expense succeeds and updates totals
  const allowed = await requestAuthStorage.run({ authorizeExpenseWrite: true }, async () =>
    JSON.parse(await addTool.invoke({ category: "books", amount: 500 }))
  );
  assert.equal(allowed.added, true);
  assert.equal(allowed.updatedBudget.totalExpenses, 14000);

  await assert.rejects(() => addTool.invoke({ category: "books", amount: -100 }));
});

test("POST /expenses/chat validates input and returns final response", async () => {
  const mockAgent = {
    invoke: async ({ messages }) => ({
      messages: [
        { role: "user", content: messages[0].content },
        { role: "tool", content: "{\"totalExpenses\":13500}" },
        {
          role: "assistant",
          content:
            "Shopping is your highest spending category at INR 5,500. You have spent INR 13,500 of INR 20,000, leaving INR 6,500."
        }
      ]
    })
  };

  const { baseUrl, close } = await startTestServer(mockAgent);
  try {
    const badRes = await fetch(`${baseUrl}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt: "" })
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${baseUrl}/expenses/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prompt: "Where am I spending the most money and how much budget is left?"
      })
    });
    assert.equal(okRes.status, 200);
    const body = await okRes.json();
    assert.deepEqual(Object.keys(body), ["response"]);
    assert.match(body.response, /13,500/);
  } finally {
    await close();
  }
});
