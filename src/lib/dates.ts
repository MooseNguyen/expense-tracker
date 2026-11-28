export const TIME_ZONE = "Asia/Ho_Chi_Minh";

/** month is 1-12 */
export type YearMonth = { year: number; month: number };

const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const pad = (value: number) => String(value).padStart(2, "0");

/** Today's date in Vietnam as "YYYY-MM-DD", regardless of the server's timezone. */
export function todayIso(now = new Date()) {
  return isoDateFormatter.format(now);
}

export function currentYearMonth(now = new Date()): YearMonth {
  const [year, month] = todayIso(now).split("-").map(Number);
  return { year, month };
}

/** Parses a "YYYY-MM" search param; falls back to the current month when invalid. */
export function parseMonthParam(
  param: string | string[] | undefined,
  now = new Date(),
): YearMonth {
  if (typeof param === "string") {
    const match = /^(\d{4})-(\d{2})$/.exec(param);
    if (match) {
      const year = Number(match[1]);
      const month = Number(match[2]);
      if (year >= 2000 && year <= 2100 && month >= 1 && month <= 12)
        return { year, month };
    }
  }
  return currentYearMonth(now);
}

export function toMonthParam({ year, month }: YearMonth) {
  return `${year}-${pad(month)}`;
}

export function shiftMonth({ year, month }: YearMonth, delta: number): YearMonth {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** Half-open date range [from, to) covering the month, as ISO dates. */
export function monthRange(yearMonth: YearMonth) {
  const next = shiftMonth(yearMonth, 1);
  return {
    from: `${yearMonth.year}-${pad(yearMonth.month)}-01`,
    to: `${next.year}-${pad(next.month)}-01`,
  };
}

export function formatMonthLabel({ year, month }: YearMonth) {
  return `Tháng ${month}/${year}`;
}

/** Strictly validates a "YYYY-MM-DD" calendar date (rejects 2026-02-30). */
export function isValidIsoDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;
  const [year, month, day] = match.slice(1).map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const dayLabelFormatter = new Intl.DateTimeFormat("vi-VN", {
  timeZone: "UTC",
  weekday: "long",
  day: "numeric",
  month: "numeric",
});

/** "2026-11-27" → "Thứ Sáu, 27/11" */
export function formatDayLabel(isoDate: string) {
  const [year, month, day] = isoDate.split("-").map(Number);
  const label = dayLabelFormatter.format(new Date(Date.UTC(year, month - 1, day)));
  return label.charAt(0).toUpperCase() + label.slice(1);
}
