/** Largest amount accepted per transaction/budget; mirrors the database CHECK constraint. */
export const MAX_AMOUNT = 999_999_999_999;

const vndFormatter = new Intl.NumberFormat("vi-VN", {
  style: "currency",
  currency: "VND",
  maximumFractionDigits: 0,
});

const groupFormatter = new Intl.NumberFormat("vi-VN", { maximumFractionDigits: 0 });

/** 1234567 → "1.234.567 ₫" */
export function formatVnd(amount: number) {
  return vndFormatter.format(amount);
}

/** 1234567 → "1.234.567" (for inputs, without the currency symbol) */
export function formatAmountInput(amount: number) {
  return groupFormatter.format(amount);
}

// Plain digits ("50000") or digits with consistent thousand groups ("1.250.000", "50,000").
const AMOUNT_PATTERN = /^(\d+|\d{1,3}(?:([.,\s])\d{3})(?:\2\d{3})*)$/;
// "50k" shorthand: whole thousands only, so "12.5k" is rejected instead of misread.
const THOUSANDS_SHORTHAND_PATTERN = /^(\d+)\s*k$/;

/**
 * Parses user input such as "50.000", "50,000", "50000 ₫" or "50k" into whole VND.
 * Returns null for anything that is not a positive whole amount within MAX_AMOUNT.
 */
export function parseVnd(input: string): number | null {
  const normalized = input
    .trim()
    .toLowerCase()
    .replace(/\s*(₫|đ|vnd)$/, "");

  const shorthand = THOUSANDS_SHORTHAND_PATTERN.exec(normalized);
  let amount: number;
  if (shorthand) {
    amount = Number(shorthand[1]) * 1000;
  } else if (AMOUNT_PATTERN.test(normalized)) {
    amount = Number(normalized.replace(/[.,\s]/g, ""));
  } else {
    return null;
  }

  if (!Number.isSafeInteger(amount) || amount <= 0 || amount > MAX_AMOUNT) return null;
  return amount;
}
