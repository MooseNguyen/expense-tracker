import { cache } from "react";

import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/lib/supabase/database.types";
import type { TransactionKind } from "@/lib/validation";

export type Category = Tables<"categories">;
export type Transaction = Tables<"transactions">;
export type Budget = Tables<"budgets">;
export type DateRange = { from: string; to: string };
export type CategoryTotal = { categoryId: string; kind: TransactionKind; total: number };

/**
 * Server-only data access. Every function verifies the user first; RLS then limits rows
 * to that user. Raw database errors are logged and replaced with a generic error so
 * internal details never reach the client.
 */
function fail(operation: string, error: { code?: string; message: string }): never {
  console.error(`data: ${operation} failed`, error.code ?? "", error.message);
  throw new Error("Không tải được dữ liệu.");
}

async function getClient() {
  await requireUser();
  return createClient();
}

export const getCategories = cache(async () => {
  const supabase = await getClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .order("kind")
    .order("name");
  if (error) fail("getCategories", error);
  return data;
});

export async function getTransactions(
  range: DateRange,
  filter: { kind?: TransactionKind; categoryId?: string } = {},
) {
  const supabase = await getClient();
  let query = supabase
    .from("transactions")
    .select("*")
    .gte("occurred_on", range.from)
    .lt("occurred_on", range.to)
    .order("occurred_on", { ascending: false })
    .order("created_at", { ascending: false });

  if (filter.kind) query = query.eq("kind", filter.kind);
  if (filter.categoryId) query = query.eq("category_id", filter.categoryId);

  const { data, error } = await query;
  if (error) fail("getTransactions", error);
  return data;
}

export async function getCategoryTotals(range: DateRange): Promise<CategoryTotal[]> {
  const supabase = await getClient();
  const { data, error } = await supabase.rpc("category_totals", {
    p_from: range.from,
    p_to: range.to,
  });
  if (error) fail("getCategoryTotals", error);
  return data.map((row) => ({
    categoryId: row.category_id,
    kind: row.kind,
    total: Number(row.total),
  }));
}

export async function getBalance() {
  const supabase = await getClient();
  const { data, error } = await supabase.rpc("get_balance");
  if (error) fail("getBalance", error);
  return Number(data);
}

export async function getBudgets() {
  const supabase = await getClient();
  const { data, error } = await supabase.from("budgets").select("*");
  if (error) fail("getBudgets", error);
  return data;
}

export function sumByKind(totals: CategoryTotal[], kind: TransactionKind) {
  return totals
    .filter((row) => row.kind === kind)
    .reduce((sum, row) => sum + row.total, 0);
}
