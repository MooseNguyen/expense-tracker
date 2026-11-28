"use server";

import { revalidatePath } from "next/cache";

import { serverError, validationError, type ActionState } from "@/lib/action-state";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { categoryFormSchema, categoryUpdateSchema, idSchema } from "@/lib/validation";

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

const duplicateName: ActionState = {
  status: "error",
  message: "Tên danh mục đã tồn tại.",
  fieldErrors: { name: ["Tên danh mục đã tồn tại."] },
};

export async function saveCategory(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  await requireUser();
  const supabase = await createClient();
  const rawId = formData.get("id");

  if (rawId) {
    const id = idSchema.safeParse(rawId);
    const parsed = categoryUpdateSchema.safeParse({
      name: formData.get("name"),
      color: formData.get("color"),
    });
    if (!id.success) return { status: "error", message: "Danh mục không hợp lệ." };
    if (!parsed.success) return validationError(parsed.error);

    const { error } = await supabase
      .from("categories")
      .update(parsed.data)
      .eq("id", id.data);
    if (error?.code === UNIQUE_VIOLATION) return duplicateName;
    if (error) return serverError("updateCategory", error);
  } else {
    const parsed = categoryFormSchema.safeParse({
      name: formData.get("name"),
      kind: formData.get("kind"),
      color: formData.get("color"),
    });
    if (!parsed.success) return validationError(parsed.error);

    const { error } = await supabase.from("categories").insert(parsed.data);
    if (error?.code === UNIQUE_VIOLATION) return duplicateName;
    if (error) return serverError("createCategory", error);
  }

  revalidatePath("/", "layout");
  return {
    status: "success",
    message: rawId ? "Đã cập nhật danh mục." : "Đã thêm danh mục.",
  };
}

/**
 * Deletes a category, or archives it when transactions still reference it so history
 * and totals stay intact.
 */
export async function removeCategory(id: string): Promise<ActionState> {
  await requireUser();
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Danh mục không hợp lệ." };

  const supabase = await createClient();
  const { error } = await supabase.from("categories").delete().eq("id", parsedId.data);

  if (error?.code === FOREIGN_KEY_VIOLATION) {
    const { error: archiveError } = await supabase
      .from("categories")
      .update({ archived_at: new Date().toISOString() })
      .eq("id", parsedId.data);
    if (archiveError) return serverError("archiveCategory", archiveError);

    revalidatePath("/", "layout");
    return {
      status: "success",
      message: "Danh mục đã có giao dịch nên được lưu trữ thay vì xoá.",
    };
  }
  if (error) return serverError("deleteCategory", error);

  revalidatePath("/", "layout");
  return { status: "success", message: "Đã xoá danh mục." };
}

export async function restoreCategory(id: string): Promise<ActionState> {
  await requireUser();
  const parsedId = idSchema.safeParse(id);
  if (!parsedId.success) return { status: "error", message: "Danh mục không hợp lệ." };

  const supabase = await createClient();
  const { error } = await supabase
    .from("categories")
    .update({ archived_at: null })
    .eq("id", parsedId.data);
  if (error) return serverError("restoreCategory", error);

  revalidatePath("/", "layout");
  return { status: "success", message: "Đã khôi phục danh mục." };
}
