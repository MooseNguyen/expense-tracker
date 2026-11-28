import type { Metadata } from "next";
import { connection } from "next/server";

import { BudgetForm } from "@/components/budgets/budget-form";
import { BudgetProgress } from "@/components/budgets/budget-progress";
import { EmptyState } from "@/components/empty-state";
import { getBudgets, getCategories, getCategoryTotals } from "@/lib/data";
import { currentYearMonth, formatMonthLabel, monthRange } from "@/lib/dates";

export const metadata: Metadata = { title: "Ngân sách" };

export default async function BudgetsPage() {
  // "Current month" depends on request time, so render per request.
  await connection();
  const month = currentYearMonth();
  const [categories, budgets, totals] = await Promise.all([
    getCategories(),
    getBudgets(),
    getCategoryTotals(monthRange(month)),
  ]);

  const expenseCategories = categories.filter(
    (category) => category.kind === "expense" && !category.archived_at,
  );
  const budgetByCategory = new Map(
    budgets.map((budget) => [budget.category_id, budget.amount]),
  );
  const spentByCategory = new Map(totals.map((row) => [row.categoryId, row.total]));

  return (
    <>
      <div className="flex flex-col gap-1">
        <h1 className="text-xl font-semibold">Ngân sách</h1>
        <p className="text-sm text-muted-foreground">
          Hạn mức áp dụng cho mọi tháng. Tiến độ bên dưới tính cho{" "}
          {formatMonthLabel(month).toLowerCase()}.
        </p>
      </div>

      {expenseCategories.length === 0 ? (
        <EmptyState title="Chưa có danh mục chi tiêu">
          Thêm danh mục chi tiêu trước khi đặt ngân sách.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {expenseCategories.map((category) => {
            const limit = budgetByCategory.get(category.id);
            const spent = spentByCategory.get(category.id) ?? 0;
            return (
              <li
                key={category.id}
                className="flex flex-col gap-3 rounded-xl border bg-card p-4"
              >
                {limit ? (
                  <BudgetProgress label={category.name} spent={spent} limit={limit} />
                ) : (
                  <div className="flex items-center gap-2 text-sm font-medium">
                    <span
                      aria-hidden
                      className="size-3 rounded-full"
                      style={{ backgroundColor: category.color }}
                    />
                    {category.name}
                  </div>
                )}
                <BudgetForm
                  categoryId={category.id}
                  categoryName={category.name}
                  amount={limit}
                />
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
