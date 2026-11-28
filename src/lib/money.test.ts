import { describe, expect, it } from "vitest";

import { formatAmountInput, formatVnd, MAX_AMOUNT, parseVnd } from "./money";

// Intl may use a non-breaking space before the currency sign.
const normalizeSpaces = (value: string) => value.replace(/\s/g, " ");

describe("parseVnd", () => {
  it.each([
    ["50000", 50_000],
    ["50.000", 50_000],
    ["50,000", 50_000],
    [" 1.250.000 ₫ ", 1_250_000],
    ["50k", 50_000],
    ["50K", 50_000],
    ["200 vnd", 200],
    [String(MAX_AMOUNT), MAX_AMOUNT],
  ])("parses %j", (input, expected) => {
    expect(parseVnd(input)).toBe(expected);
  });

  it.each([
    "",
    "abc",
    "0",
    "-5000",
    "12.5k",
    "5.00",
    "1.2345",
    "1.000,000",
    "1e6",
    String(MAX_AMOUNT + 1),
    "99999999999999999999",
  ])("rejects %j", (input) => {
    expect(parseVnd(input)).toBeNull();
  });
});

describe("formatVnd", () => {
  it("uses Vietnamese grouping and the dong sign", () => {
    expect(normalizeSpaces(formatVnd(1_234_567))).toBe("1.234.567 ₫");
  });

  it("formats zero and negatives", () => {
    expect(normalizeSpaces(formatVnd(0))).toBe("0 ₫");
    expect(normalizeSpaces(formatVnd(-50_000))).toBe("-50.000 ₫");
  });
});

describe("formatAmountInput", () => {
  it("groups thousands without a currency symbol", () => {
    expect(formatAmountInput(1_500_000)).toBe("1.500.000");
  });
});
