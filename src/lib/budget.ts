export const BUDGET_WARNING_RATIO = 0.8;

export type BudgetState = "ok" | "warning" | "over";

export function getBudgetStatus(spent: number, limit: number) {
  const ratio = limit > 0 ? spent / limit : 0;
  const state: BudgetState =
    ratio > 1 ? "over" : ratio >= BUDGET_WARNING_RATIO ? "warning" : "ok";
  return { ratio, percent: Math.round(ratio * 100), remaining: limit - spent, state };
}
