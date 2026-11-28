"use server";

import { revalidatePath } from "next/cache";

import { serverError, validationError, type ActionState } from "@/lib/action-state";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { idSchema, transactionFormSchema } from "@/lib/validation";

const FOREIGN_KEY_VIOLATION = "23503";

export async function saveTransaction(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireUser();

  const parsed = transactionFormSchema.safeParse({
    kind: formData.get("kind"),
    amount: formData.get("amount"),
    categoryId: formData.get("categoryId"),
    occurredOn: formData.get("occurredOn"),
    note: formData.get("note"),
  });
  if (!parsed.success) return validationError(parsed.error);

  const rawId = formData.get("id");
  const id = rawId ? idSchema.safeParse(rawId) : null;
  if (id && !id.success) return { status: "error", message: "Giao dịch không hợp lệ." };

  const { kind, amount, categoryId, occurredOn, note } = parsed.data;
  const values = { kind, amount, category_id: categoryId, occurred_on: occurredOn, note };
  const supabase = await createClient();

  const { error } = id
    ? await supabase.from("transactions").update(values).eq("id", id.data)
    : await supabase.from("transactions").insert(values);

  if (error) {
    // Category of another kind, or one that no longer exists.
    if (error.code === FOREIGN_KEY_VIOLATION) {
      return {
        status: "error",
        message: "Danh mục không hợp lệ.",
        fieldErrors: { categoryId: ["Danh mục không hợp lệ."] },
      };
    }
    return serverError("saveTransaction", error);
  }

  revalidatePath("/", "layout");
  return {
    status: "success",
    message: id ? "Đã cập nhật giao dịch." : "Đã thêm giao dịch.",
  };
}

export async function deleteTransaction(id: string): Promise<ActionState> {
  await requireUser();
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Giao dịch không hợp lệ." };

  const supabase = await createClient();
  const { error } = await supabase.from("transactions").delete().eq("id", parsedId.data);
  if (error) return serverError("deleteTransaction", error);

  revalidatePath("/", "layout");
  return { status: "success", message: "Đã xoá giao dịch." };
}
