import { getBudgetStatus } from "@/lib/budget";
import { formatVnd } from "@/lib/money";
import { cn } from "@/lib/utils";

const STATE_STYLES = {
  ok: { bar: "bg-emerald-500", text: "text-muted-foreground" },
  warning: { bar: "bg-amber-500", text: "text-amber-700 dark:text-amber-400" },
  over: { bar: "bg-destructive", text: "text-destructive" },
} as const;

type BudgetProgressProps = { label: string; spent: number; limit: number };

export function BudgetProgress({ label, spent, limit }: BudgetProgressProps) {
  const status = getBudgetStatus(spent, limit);
  const styles = STATE_STYLES[status.state];
  const summary =
    status.state === "over"
      ? `Vượt ${formatVnd(-status.remaining)}`
      : `Còn ${formatVnd(status.remaining)}`;

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between gap-2 text-sm">
        <span className="truncate font-medium">{label}</span>
        <span className="shrink-0 text-muted-foreground tabular-nums">
          {formatVnd(spent)} / {formatVnd(limit)}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`Ngân sách ${label}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.min(status.percent, 100)}
        aria-valuetext={`Đã dùng ${status.percent}%. ${summary}`}
        className="h-2 overflow-hidden rounded-full bg-muted"
      >
        <div
          className={cn("h-full rounded-full transition-all", styles.bar)}
          style={{ width: `${Math.min(status.ratio, 1) * 100}%` }}
        />
      </div>
      <p className={cn("text-xs", styles.text)}>
        {status.percent}% · {summary}
      </p>
    </div>
  );
}
