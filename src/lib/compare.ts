/**
 * Percent change from `previous` to `current`, rounded. Null when there is no baseline
 * (previous is 0), because "+∞%" is not useful to show.
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}
