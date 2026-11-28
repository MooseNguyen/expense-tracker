import { describe, expect, it } from "vitest";

import { categoryFormSchema, transactionFormSchema } from "./validation";

const validTransaction = {
  kind: "expense",
  amount: "45.000",
  categoryId: "2b1f3c4d-5e6f-4a1b-8c9d-0e1f2a3b4c5d",
  occurredOn: "2026-11-27",
  note: "  Bún chả  ",
};

describe("transactionFormSchema", () => {
  it("parses amount and trims the note", () => {
    expect(transactionFormSchema.parse(validTransaction)).toEqual({
      ...validTransaction,
      amount: 45_000,
      note: "Bún chả",
    });
  });

  it("turns an empty or missing note into null", () => {
    expect(
      transactionFormSchema.parse({ ...validTransaction, note: "  " }).note,
    ).toBeNull();
    expect(
      transactionFormSchema.parse({ ...validTransaction, note: undefined }).note,
    ).toBeNull();
  });

  it("reports field errors in Vietnamese", () => {
    const result = transactionFormSchema.safeParse({
      ...validTransaction,
      amount: "abc",
      categoryId: "",
      occurredOn: "2026-02-30",
      note: "x".repeat(501),
    });
    expect(result.success).toBe(false);
    const errors = result.error?.flatten().fieldErrors;
    expect(errors?.amount).toEqual(["Số tiền không hợp lệ."]);
    expect(errors?.categoryId).toEqual(["Vui lòng chọn danh mục."]);
    expect(errors?.occurredOn).toEqual(["Ngày không hợp lệ."]);
    expect(errors?.note).toEqual(["Ghi chú tối đa 500 ký tự."]);
  });

  it("rejects unknown kinds", () => {
    expect(
      transactionFormSchema.safeParse({ ...validTransaction, kind: "transfer" }).success,
    ).toBe(false);
  });
});

describe("categoryFormSchema", () => {
  it("trims the name and only allows palette colors", () => {
    expect(
      categoryFormSchema.parse({ name: "  Cà phê ", kind: "expense", color: "#f97316" })
        .name,
    ).toBe("Cà phê");
    expect(
      categoryFormSchema.safeParse({ name: "Cà phê", kind: "expense", color: "#123456" })
        .success,
    ).toBe(false);
  });

  it("rejects blank and too long names", () => {
    expect(
      categoryFormSchema.safeParse({ name: "   ", kind: "expense", color: "#f97316" })
        .success,
    ).toBe(false);
    expect(
      categoryFormSchema.safeParse({
        name: "a".repeat(51),
        kind: "expense",
        color: "#f97316",
      }).success,
    ).toBe(false);
  });
});
