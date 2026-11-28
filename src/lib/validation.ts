import { z } from "zod";

import { isValidIsoDate } from "@/lib/dates";
import { parseVnd } from "@/lib/money";

export const transactionKindSchema = z.enum(["expense", "income"]);
export type TransactionKind = z.infer<typeof transactionKindSchema>;

/** Colors offered in the category picker; the database only checks the hex format. */
export const CATEGORY_COLORS = [
  "#f97316",
  "#ef4444",
  "#ec4899",
  "#a855f7",
  "#6366f1",
  "#0ea5e9",
  "#14b8a6",
  "#22c55e",
  "#16a34a",
  "#eab308",
  "#64748b",
] as const;

const amountSchema = z
  .string({ error: "Vui lòng nhập số tiền." })
  .transform((value, ctx) => {
    const amount = parseVnd(value);
    if (amount === null) {
      ctx.addIssue({ code: "custom", message: "Số tiền không hợp lệ." });
      return z.NEVER;
    }
    return amount;
  });

const dateSchema = z
  .string({ error: "Vui lòng chọn ngày." })
  .refine(isValidIsoDate, "Ngày không hợp lệ.")
  .refine(
    (value) => value >= "2000-01-01" && value <= "2100-12-31",
    "Ngày không hợp lệ.",
  );

const optionalNoteSchema = z
  .string()
  .trim()
  .max(500, "Ghi chú tối đa 500 ký tự.")
  .transform((value) => (value === "" ? null : value))
  .nullable()
  .optional()
  .transform((value) => value ?? null);

export const transactionFormSchema = z.object({
  kind: transactionKindSchema,
  amount: amountSchema,
  categoryId: z.uuid("Vui lòng chọn danh mục."),
  occurredOn: dateSchema,
  note: optionalNoteSchema,
});
export type TransactionInput = z.output<typeof transactionFormSchema>;

export const categoryFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập tên danh mục.")
    .max(50, "Tên tối đa 50 ký tự."),
  kind: transactionKindSchema,
  color: z.enum(CATEGORY_COLORS, "Màu không hợp lệ."),
});

export const categoryUpdateSchema = categoryFormSchema.omit({ kind: true });

export const budgetFormSchema = z.object({
  categoryId: z.uuid(),
  amount: amountSchema,
});

export const idSchema = z.uuid();
