"use server";

import { revalidatePath } from "next/cache";

import { serverError, validationError, type ActionState } from "@/lib/action-state";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { budgetFormSchema, idSchema } from "@/lib/validation";

export async function saveBudget(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const parsed = budgetFormSchema.safeParse({
    categoryId: formData.get("categoryId"),
    amount: formData.get("amount"),
  });
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { error } = await supabase.from("budgets").upsert(
    {
      user_id: user.id,
      category_id: parsed.data.categoryId,
      amount: parsed.data.amount,
    },
    { onConflict: "user_id,category_id" },
  );
  if (error) return serverError("saveBudget", error);

  revalidatePath("/", "layout");
  return { status: "success", message: "Đã lưu ngân sách." };
}

export async function clearBudget(categoryId: string): Promise<ActionState> {
  await requireUser();
  const parsedId = idSchema.safeParse(categoryId);
  if (!parsedId.success) return { status: "error", message: "Danh mục không hợp lệ." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("budgets")
    .delete()
    .eq("category_id", parsedId.data);
  if (error) return serverError("clearBudget", error);

  revalidatePath("/", "layout");
  return { status: "success", message: "Đã bỏ ngân sách." };
}
