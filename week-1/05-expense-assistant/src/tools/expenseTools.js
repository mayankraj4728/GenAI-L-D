import { AsyncLocalStorage } from "node:async_hooks";
import { tool } from "@langchain/core/tools";
import { z } from "zod";
import {
  CURRENCY,
  calculateBudgetStatus,
  calculateCategoryExpenses,
  calculateExpenseBreakdown,
  calculateTotalExpenses
} from "../data/expenseData.js";

/**
 * Per-request authorization context so write permissions are enforced in backend code,
 * never relying solely on model instructions.
 */
export const requestAuthStorage = new AsyncLocalStorage();

/**
 * Builds the four required expense tools plus the bonus add_expense tool.
 */
export function createExpenseTools(store) {
  const getTotalExpensesTool = tool(
    async () => {
      console.log("[Expense Tool Called] get_total_expenses({})");
      return JSON.stringify(calculateTotalExpenses(store.getExpenses()));
    },
    {
      name: "get_total_expenses",
      description:
        "Returns the deterministic total expenditure in INR across all recorded expenses for the month.",
      schema: z.object({})
    }
  );

  const getCategoryExpensesTool = tool(
    async ({ category }) => {
      console.log(`[Expense Tool Called] get_category_expenses(category="${category}")`);
      return JSON.stringify(calculateCategoryExpenses(store.getExpenses(), category));
    },
    {
      name: "get_category_expenses",
      description:
        "Returns total expenditure in INR for a specific expense category (e.g., food, travel, shopping, entertainment, utilities), or reports if the category is not recorded.",
      schema: z.object({
        category: z
          .string()
          .trim()
          .min(1, "Category cannot be empty")
          .describe("The expense category name to look up.")
      })
    }
  );

  const getExpenseBreakdownTool = tool(
    async () => {
      console.log("[Expense Tool Called] get_expense_breakdown({})");
      return JSON.stringify(calculateExpenseBreakdown(store.getExpenses()));
    },
    {
      name: "get_expense_breakdown",
      description:
        "Returns spending grouped and sorted by category in INR, including the highest spending category and overall total.",
      schema: z.object({})
    }
  );

  const getBudgetStatusTool = tool(
    async ({ proposedSpend }) => {
      console.log(
        `[Expense Tool Called] get_budget_status(${JSON.stringify({ proposedSpend })})`
      );
      return JSON.stringify(
        calculateBudgetStatus(store.getExpenses(), store.monthlyBudget, proposedSpend)
      );
    },
    {
      name: "get_budget_status",
      description:
        "Returns the monthly budget (INR), total spending, and remaining balance. Optionally accepts proposedSpend (non-negative number) to calculate whether an additional purchase fits within budget.",
      schema: z.object({
        proposedSpend: z
          .number()
          .finite()
          .nonnegative()
          .optional()
          .describe("Optional additional INR spend to check against the remaining budget.")
      })
    }
  );

  // Bonus tool with strict application-level authorization check
  const addExpenseTool = tool(
    async ({ category, amount }) => {
      console.log(
        `[Expense Tool Called] add_expense(category="${category}", amount=${amount})`
      );
      const auth = requestAuthStorage.getStore();
      if (!auth?.authorizeExpenseWrite) {
        return JSON.stringify({
          added: false,
          error:
            "Expense modification is not authorized for this request. Re-submit with authorizeExpenseWrite: true to allow adding an in-memory expense."
        });
      }

      const normalizedCategory = category.trim().toLowerCase();
      const record = store.addExpenseRecord(normalizedCategory, amount);
      const updatedBudget = calculateBudgetStatus(store.getExpenses(), store.monthlyBudget);

      return JSON.stringify({
        added: true,
        currency: CURRENCY,
        record,
        note: "This change is stored in memory only and will reset when the server restarts.",
        updatedBudget
      });
    },
    {
      name: "add_expense",
      description:
        "Adds a new expense record in memory when the user explicitly requests adding an expense AND backend authorization is granted. Always mention that changes reset on server restart.",
      schema: z.object({
        category: z
          .string()
          .trim()
          .min(1, "Category cannot be empty")
          .describe("Expense category (e.g., food, travel, shopping, entertainment, utilities)."),
        amount: z
          .number()
          .finite()
          .positive("Amount must be a positive finite number")
          .describe("Expense amount in INR (must be > 0).")
      })
    }
  );

  return [
    getTotalExpensesTool,
    getCategoryExpensesTool,
    getExpenseBreakdownTool,
    getBudgetStatusTool,
    addExpenseTool
  ];
}
