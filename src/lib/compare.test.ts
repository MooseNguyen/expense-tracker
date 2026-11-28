import { describe, expect, it } from "vitest";

import { percentChange } from "./compare";

describe("percentChange", () => {
  it.each([
    [150, 100, 50],
    [50, 100, -50],
    [100, 100, 0],
    [0, 100, -100],
    [1, 3, -67],
  ])("%i vs %i → %i%%", (current, previous, expected) => {
    expect(percentChange(current, previous)).toBe(expected);
  });

  it("returns null without a baseline", () => {
    expect(percentChange(100, 0)).toBeNull();
  });
});
