"use client";

import { useState } from "react";

import type { Category, Transaction } from "@/lib/data";
import { formatDayLabel } from "@/lib/dates";
import { formatVnd } from "@/lib/money";
import { cn } from "@/lib/utils";

import { TransactionSheet } from "./transaction-sheet";

type TransactionListProps = {
  transactions: Transaction[];
  categories: Category[];
};

function groupByDay(transactions: Transaction[]) {
  const groups = new Map<string, Transaction[]>();
  for (const transaction of transactions) {
    const day = groups.get(transaction.occurred_on) ?? [];
    day.push(transaction);
    groups.set(transaction.occurred_on, day);
  }
  return [...groups.entries()];
}

export function TransactionList({ transactions, categories }: TransactionListProps) {
  // Kept separate from `open` so the sheet keeps its content during the close animation.
  const [editing, setEditing] = useState<Transaction | undefined>();
  const [open, setOpen] = useState(false);
  const categoryById = new Map(categories.map((category) => [category.id, category]));

  return (
    <>
      <div className="flex flex-col gap-6">
        {groupByDay(transactions).map(([day, items]) => {
          const dayNet = items.reduce(
            (sum, item) => sum + (item.kind === "income" ? item.amount : -item.amount),
            0,
          );
          return (
            <section key={day} aria-labelledby={`day-${day}`}>
              <div className="mb-2 flex items-baseline justify-between text-sm text-muted-foreground">
                <h3 id={`day-${day}`}>{formatDayLabel(day)}</h3>
                <span className="tabular-nums">{formatVnd(dayNet)}</span>
              </div>
              <ul className="divide-y rounded-xl border bg-card">
                {items.map((item) => {
                  const category = categoryById.get(item.category_id);
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(item);
                          setOpen(true);
                        }}
                        className="flex min-h-14 w-full items-center gap-3 px-4 py-3 text-left outline-none first:rounded-t-xl last:rounded-b-xl hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
                      >
                        <span
                          aria-hidden
                          className="size-3 shrink-0 rounded-full"
                          style={{ backgroundColor: category?.color ?? "#64748b" }}
                        />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="truncate font-medium">
                            {category?.name ?? "Không rõ"}
                          </span>
                          {item.note ? (
                            <span className="truncate text-sm text-muted-foreground">
                              {item.note}
                            </span>
                          ) : null}
                        </span>
                        <span
                          className={cn(
                            "shrink-0 font-semibold tabular-nums",
                            item.kind === "income" &&
                              "text-emerald-600 dark:text-emerald-400",
                          )}
                        >
                          <span className="sr-only">
                            {item.kind === "income" ? "Thu" : "Chi"}{" "}
                          </span>
                          {item.kind === "income" ? "+" : "−"}
                          {formatVnd(item.amount)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <TransactionSheet
        open={open}
        onOpenChange={setOpen}
        categories={categories}
        transaction={editing}
      />
    </>
  );
}
