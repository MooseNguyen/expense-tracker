import Link from "next/link";

import type { Category, CategoryTotal } from "@/lib/data";
import { formatVnd } from "@/lib/money";

type CategoryBreakdownProps = {
  totals: CategoryTotal[];
  categories: Category[];
  monthParam: string;
};

/** Expense share per category as plain bars: lighter and more accessible than a chart. */
export function CategoryBreakdown({
  totals,
  categories,
  monthParam,
}: CategoryBreakdownProps) {
  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const rows = totals
    .filter((row) => row.kind === "expense")
    .sort((a, b) => b.total - a.total);
  const grandTotal = rows.reduce((sum, row) => sum + row.total, 0);

  return (
    <ul className="flex flex-col gap-3">
      {rows.map((row) => {
        const category = categoryById.get(row.categoryId);
        const share = grandTotal > 0 ? row.total / grandTotal : 0;
        const percent = Math.round(share * 100);
        return (
          <li key={row.categoryId}>
            <Link
              href={`/transactions?month=${monthParam}&kind=expense&category=${row.categoryId}`}
              className="-mx-2 flex flex-col gap-1.5 rounded-lg px-2 py-1.5 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <div className="flex items-baseline justify-between gap-2 text-sm">
                <span className="flex items-center gap-2 truncate">
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: category?.color }}
                  />
                  {category?.name ?? "Không rõ"}
                </span>
                <span className="shrink-0 tabular-nums">
                  {formatVnd(row.total)}{" "}
                  <span className="text-muted-foreground">({percent}%)</span>
                </span>
              </div>
              <div aria-hidden className="h-2 overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full"
                  style={{ width: `${share * 100}%`, backgroundColor: category?.color }}
                />
              </div>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
