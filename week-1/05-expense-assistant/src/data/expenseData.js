export const INITIAL_EXPENSES = [
  { id: 1, category: "food", amount: 450 },
  { id: 2, category: "travel", amount: 1200 },
  { id: 3, category: "shopping", amount: 2500 },
  { id: 4, category: "food", amount: 800 },
  { id: 5, category: "entertainment", amount: 1500 },
  { id: 6, category: "travel", amount: 600 },
  { id: 7, category: "food", amount: 950 },
  { id: 8, category: "shopping", amount: 3000 },
  { id: 9, category: "utilities", amount: 1800 },
  { id: 10, category: "entertainment", amount: 700 }
];

export const MONTHLY_BUDGET = 20000;
export const CURRENCY = "INR";

/**
 * Creates an isolated in-memory expense store initialized with starter data.
 */
export function createExpenseStore(
  initialExpenses = INITIAL_EXPENSES,
  monthlyBudget = MONTHLY_BUDGET
) {
  const expenses = initialExpenses.map((item) => ({ ...item }));
  return {
    monthlyBudget,
    getExpenses: () => expenses.map((item) => ({ ...item })),
    addExpenseRecord: (category, amount) => {
      const nextId = expenses.reduce((max, item) => Math.max(max, item.id), 0) + 1;
      const record = { id: nextId, category, amount };
      expenses.push(record);
      return { ...record };
    }
  };
}

/**
 * Calculates total expenditure deterministically.
 */
export function calculateTotalExpenses(expenses) {
  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, 0);
  return {
    currency: CURRENCY,
    totalExpenses,
    transactionCount: expenses.length
  };
}

/**
 * Calculates expenditure for a single normalized category or returns not-found metadata.
 */
export function calculateCategoryExpenses(expenses, rawCategory) {
  const normalized = typeof rawCategory === "string" ? rawCategory.trim().toLowerCase() : "";
  const availableCategories = [...new Set(expenses.map((item) => item.category.toLowerCase()))];

  if (!normalized) {
    return {
      found: false,
      currency: CURRENCY,
      category: rawCategory ?? "",
      availableCategories,
      message: "Category must be a non-empty string."
    };
  }

  const matching = expenses.filter((item) => item.category.toLowerCase() === normalized);
  if (matching.length === 0) {
    return {
      found: false,
      currency: CURRENCY,
      category: normalized,
      totalAmount: 0,
      transactionCount: 0,
      availableCategories,
      message: `No recorded expenses found for category "${normalized}".`
    };
  }

  const totalAmount = matching.reduce((sum, item) => sum + item.amount, 0);
  return {
    found: true,
    currency: CURRENCY,
    category: normalized,
    totalAmount,
    transactionCount: matching.length
  };
}

/**
 * Groups expenses by category, sorts descending, and identifies highest spending category.
 */
export function calculateExpenseBreakdown(expenses) {
  const totalsByCategory = {};
  for (const item of expenses) {
    const key = item.category.toLowerCase();
    totalsByCategory[key] = (totalsByCategory[key] || 0) + item.amount;
  }

  const breakdown = Object.entries(totalsByCategory)
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount);

  const totalExpenses = breakdown.reduce((sum, entry) => sum + entry.amount, 0);
  const highestCategory = breakdown.length > 0 ? breakdown[0] : null;

  return {
    currency: CURRENCY,
    totalExpenses,
    highestCategory,
    breakdown
  };
}

/**
 * Calculates monthly budget status and optionally evaluates a proposed additional spend.
 */
export function calculateBudgetStatus(expenses, monthlyBudget, proposedSpend) {
  const totalExpenses = expenses.reduce((sum, item) => sum + item.amount, 0);
  const remainingBudget = monthlyBudget - totalExpenses;
  const result = {
    currency: CURRENCY,
    monthlyBudget,
    totalExpenses,
    remainingBudget,
    isOverBudget: remainingBudget < 0,
    overBudgetBy: remainingBudget < 0 ? Math.abs(remainingBudget) : 0
  };

  if (proposedSpend !== undefined) {
    const projectedTotal = totalExpenses + proposedSpend;
    const projectedRemaining = monthlyBudget - projectedTotal;
    result.proposedSpend = proposedSpend;
    result.projectedTotal = projectedTotal;
    result.projectedRemaining = projectedRemaining;
    result.canAffordProposedSpend = projectedRemaining >= 0;
    result.exceedsBudgetBy = projectedRemaining < 0 ? Math.abs(projectedRemaining) : 0;
  }

  return result;
}
