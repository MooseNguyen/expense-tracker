import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";

import { BudgetProgress } from "@/components/budgets/budget-progress";
import { CategoryBreakdown } from "@/components/dashboard/category-breakdown";
import { EmptyState } from "@/components/empty-state";
import { MonthSwitcher } from "@/components/month-switcher";
import { AddTransactionButton } from "@/components/transactions/add-transaction-button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { percentChange } from "@/lib/compare";
import {
  getBalance,
  getBudgets,
  getCategories,
  getCategoryTotals,
  sumByKind,
} from "@/lib/data";
import { monthRange, parseMonthParam, shiftMonth, toMonthParam } from "@/lib/dates";
import { formatVnd } from "@/lib/money";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Tổng quan" };

export default async function DashboardPage({ searchParams }: PageProps<"/">) {
  // The default month ("now") depends on request time, so render per request.
  await connection();
  const month = parseMonthParam((await searchParams).month);
  const monthParam = toMonthParam(month);

  const [categories, totals, previousTotals, balance, budgets] = await Promise.all([
    getCategories(),
    getCategoryTotals(monthRange(month)),
    getCategoryTotals(monthRange(shiftMonth(month, -1))),
    getBalance(),
    getBudgets(),
  ]);

  const income = sumByKind(totals, "income");
  const expense = sumByKind(totals, "expense");
  const expenseChange = percentChange(expense, sumByKind(previousTotals, "expense"));
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const spentByCategory = new Map(totals.map((row) => [row.categoryId, row.total]));
  const budgetRows = budgets
    .map((budget) => ({
      ...budget,
      name: categoryById.get(budget.category_id)?.name ?? "Không rõ",
      spent: spentByCategory.get(budget.category_id) ?? 0,
    }))
    .sort((a, b) => b.spent / b.amount - a.spent / a.amount);

  return (
    <>
      <h1 className="sr-only">Tổng quan</h1>
      <MonthSwitcher month={month} basePath="/" />

      <section aria-label="Tóm tắt" className="grid grid-cols-2 gap-3">
        <Card size="sm" className="col-span-2">
          <CardHeader>
            <CardTitle className="text-sm font-normal text-muted-foreground">
              Số dư hiện tại
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p
              className={cn(
                "text-3xl font-semibold tabular-nums",
                balance < 0 && "text-destructive",
              )}
            >
              {formatVnd(balance)}
            </p>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm font-normal text-muted-foreground">
              Thu
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-lg font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatVnd(income)}
            </p>
          </CardContent>
        </Card>
        <Card size="sm">
          <CardHeader>
            <CardTitle className="text-sm font-normal text-muted-foreground">
              Chi
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-col gap-0.5">
            <p className="text-lg font-semibold tabular-nums">{formatVnd(expense)}</p>
            {expenseChange !== null ? (
              <p
                className={cn(
                  "text-xs",
                  expenseChange > 0
                    ? "text-amber-700 dark:text-amber-400"
                    : "text-emerald-700 dark:text-emerald-400",
                )}
              >
                {expenseChange > 0 ? "+" : ""}
                {expenseChange}% so với tháng trước
              </p>
            ) : null}
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="breakdown-title" className="flex flex-col gap-3">
        <h2 id="breakdown-title" className="font-medium">
          Chi tiêu theo danh mục
        </h2>
        {expense === 0 ? (
          <EmptyState title="Chưa có khoản chi nào trong tháng">
            Bấm nút + để ghi khoản chi đầu tiên.
          </EmptyState>
        ) : (
          <CategoryBreakdown
            totals={totals}
            categories={categories}
            monthParam={monthParam}
          />
        )}
      </section>

      <section aria-labelledby="budgets-title" className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between">
          <h2 id="budgets-title" className="font-medium">
            Ngân sách
          </h2>
          <Link
            href="/budgets"
            className="text-sm text-primary underline-offset-4 hover:underline"
          >
            Quản lý
          </Link>
        </div>
        {budgetRows.length === 0 ? (
          <EmptyState title="Chưa đặt ngân sách">
            <Link href="/budgets" className="text-primary underline underline-offset-4">
              Đặt hạn mức
            </Link>{" "}
            để được cảnh báo khi chi gần vượt.
          </EmptyState>
        ) : (
          <div className="flex flex-col gap-4 rounded-xl border bg-card p-4">
            {budgetRows.map((row) => (
              <BudgetProgress
                key={row.category_id}
                label={row.name}
                spent={row.spent}
                limit={row.amount}
              />
            ))}
          </div>
        )}
      </section>

      <AddTransactionButton categories={categories} />
    </>
  );
}
