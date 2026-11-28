import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import {
  currentYearMonth,
  formatMonthLabel,
  shiftMonth,
  toMonthParam,
  type YearMonth,
} from "@/lib/dates";

type MonthSwitcherProps = {
  month: YearMonth;
  basePath: string;
  /** Other search params to keep when switching months (e.g. filters). */
  params?: Record<string, string | undefined>;
};

export function MonthSwitcher({ month, basePath, params = {} }: MonthSwitcherProps) {
  const hrefFor = (target: YearMonth) => {
    const search = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => value && search.set(key, value));
    search.set("month", toMonthParam(target));
    return `${basePath}?${search.toString()}`;
  };

  const previous = shiftMonth(month, -1);
  const next = shiftMonth(month, 1);
  const current = currentYearMonth();
  const isFuture = next.year * 12 + next.month > current.year * 12 + current.month;
  const iconButton = buttonVariants({ variant: "ghost", size: "icon-lg" });

  return (
    <div className="flex items-center justify-between gap-2">
      <Link
        href={hrefFor(previous)}
        className={iconButton}
        aria-label={`Xem ${formatMonthLabel(previous)}`}
      >
        <ChevronLeftIcon aria-hidden />
      </Link>
      <h2 className="text-base font-semibold" aria-live="polite">
        {formatMonthLabel(month)}
      </h2>
      {isFuture ? (
        <span className="size-9" aria-hidden />
      ) : (
        <Link
          href={hrefFor(next)}
          className={iconButton}
          aria-label={`Xem ${formatMonthLabel(next)}`}
        >
          <ChevronRightIcon aria-hidden />
        </Link>
      )}
    </div>
  );
}
