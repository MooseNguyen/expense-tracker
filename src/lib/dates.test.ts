import { describe, expect, it } from "vitest";

import {
  currentYearMonth,
  formatDayLabel,
  formatMonthLabel,
  isValidIsoDate,
  monthRange,
  parseMonthParam,
  shiftMonth,
  toMonthParam,
  todayIso,
} from "./dates";

describe("todayIso", () => {
  it("uses Vietnam time, not UTC", () => {
    // 2026-11-30 18:30 UTC is already 2026-12-01 01:30 in Vietnam (UTC+7).
    expect(todayIso(new Date("2026-11-30T18:30:00Z"))).toBe("2026-12-01");
    expect(todayIso(new Date("2026-11-30T16:59:59Z"))).toBe("2026-11-30");
  });

  it("drives the current month at the year boundary", () => {
    expect(currentYearMonth(new Date("2026-12-31T17:00:00Z"))).toEqual({
      year: 2027,
      month: 1,
    });
  });
});

describe("parseMonthParam", () => {
  const now = new Date("2026-11-15T05:00:00Z");

  it("accepts YYYY-MM", () => {
    expect(parseMonthParam("2026-02", now)).toEqual({ year: 2026, month: 2 });
  });

  it.each([
    undefined,
    "",
    "2026-13",
    "2026-00",
    "26-11",
    "2026-1",
    "1999-12",
    ["2026-01"],
  ])("falls back to the current month for %j", (param) => {
    expect(parseMonthParam(param, now)).toEqual({ year: 2026, month: 11 });
  });
});

describe("shiftMonth / monthRange", () => {
  it("crosses year boundaries", () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
  });

  it("returns a half-open range", () => {
    expect(monthRange({ year: 2026, month: 12 })).toEqual({
      from: "2026-12-01",
      to: "2027-01-01",
    });
  });

  it("formats params and labels", () => {
    expect(toMonthParam({ year: 2026, month: 3 })).toBe("2026-03");
    expect(formatMonthLabel({ year: 2026, month: 3 })).toBe("Tháng 3/2026");
  });
});

describe("isValidIsoDate", () => {
  it.each(["2026-11-27", "2028-02-29"])("accepts %s", (value) => {
    expect(isValidIsoDate(value)).toBe(true);
  });

  it.each(["2026-02-30", "2026-13-01", "27/11/2026", "2026-11-27T00:00", ""])(
    "rejects %s",
    (value) => {
      expect(isValidIsoDate(value)).toBe(false);
    },
  );
});

describe("formatDayLabel", () => {
  it("returns a capitalized Vietnamese weekday", () => {
    expect(formatDayLabel("2026-11-27")).toBe("Thứ Sáu, 27/11");
  });
});
