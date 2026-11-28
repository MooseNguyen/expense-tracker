import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";

import { EmptyState } from "@/components/empty-state";
import { MonthSwitcher } from "@/components/month-switcher";
import { AddTransactionButton } from "@/components/transactions/add-transaction-button";
import { TransactionFilters } from "@/components/transactions/transaction-filters";
import { TransactionList } from "@/components/transactions/transaction-list";
import { getCategories, getTransactions } from "@/lib/data";
import { monthRange, parseMonthParam, toMonthParam } from "@/lib/dates";
import { formatVnd } from "@/lib/money";
import { idSchema, transactionKindSchema } from "@/lib/validation";

export const metadata: Metadata = { title: "Giao dịch" };

export default async function TransactionsPage({
  searchParams,
}: PageProps<"/transactions">) {
  // The default month ("now") depends on request time, so render per request.
  await connection();
  const params = await searchParams;
  const month = parseMonthParam(params.month);
  // Invalid filter params are ignored instead of failing the page.
  const kind = transactionKindSchema.safeParse(params.kind).data;
  const categoryId = idSchema.safeParse(params.category).data;

  const [categories, transactions] = await Promise.all([
    getCategories(),
    getTransactions(monthRange(month), { kind, categoryId }),
  ]);

  const income = transactions
    .filter((item) => item.kind === "income")
    .reduce((sum, item) => sum + item.amount, 0);
  const expense = transactions
    .filter((item) => item.kind === "expense")
    .reduce((sum, item) => sum + item.amount, 0);
  const hasFilter = Boolean(kind || categoryId);

  return (
    <>
      <h1 className="sr-only">Giao dịch</h1>
      <MonthSwitcher
        month={month}
        basePath="/transactions"
        params={{ kind, category: categoryId }}
      />

      {/* useSearchParams in a client component needs a Suspense boundary. */}
      <Suspense>
        <TransactionFilters categories={categories} />
      </Suspense>

      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="rounded-xl border bg-card p-3">
          <dt className="text-muted-foreground">Thu</dt>
          <dd className="font-semibold text-emerald-600 tabular-nums dark:text-emerald-400">
            {formatVnd(income)}
          </dd>
        </div>
        <div className="rounded-xl border bg-card p-3">
          <dt className="text-muted-foreground">Chi</dt>
          <dd className="font-semibold tabular-nums">{formatVnd(expense)}</dd>
        </div>
      </dl>

      {transactions.length === 0 ? (
        <EmptyState
          title={
            hasFilter ? "Không có giao dịch phù hợp" : "Chưa có giao dịch trong tháng này"
          }
        >
          {hasFilter ? "Thử bỏ bộ lọc." : "Bấm nút + để thêm giao dịch đầu tiên."}
        </EmptyState>
      ) : (
        <TransactionList
          key={toMonthParam(month)}
          transactions={transactions}
          categories={categories}
        />
      )}

      <AddTransactionButton categories={categories} />
    </>
  );
}
