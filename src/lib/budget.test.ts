import { describe, expect, it } from "vitest";

import { getBudgetStatus } from "./budget";

describe("getBudgetStatus", () => {
  it.each([
    [0, 1_000_000, "ok", 0],
    [799_999, 1_000_000, "ok", 80],
    [800_000, 1_000_000, "warning", 80],
    [1_000_000, 1_000_000, "warning", 100],
    [1_000_001, 1_000_000, "over", 100],
    [1_500_000, 1_000_000, "over", 150],
  ] as const)("spent %i of %i → %s (%i%%)", (spent, limit, state, percent) => {
    const status = getBudgetStatus(spent, limit);
    expect(status.state).toBe(state);
    expect(status.percent).toBe(percent);
    expect(status.remaining).toBe(limit - spent);
  });
});
