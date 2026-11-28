"use client";

import { ArchiveRestoreIcon, Trash2Icon } from "lucide-react";
import { useTransition } from "react";
import { toast } from "sonner";

import { removeCategory, restoreCategory } from "@/app/(app)/categories/actions";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import type { ActionState } from "@/lib/action-state";
import type { Category } from "@/lib/data";

function useCategoryAction() {
  const [isPending, startTransition] = useTransition();
  const run = (action: () => Promise<ActionState>) =>
    startTransition(async () => {
      const result = await action();
      if (result.status === "success") toast.success(result.message);
      if (result.status === "error") toast.error(result.message);
    });
  return { isPending, run };
}

export function RemoveCategoryButton({ category }: { category: Category }) {
  const { isPending, run } = useCategoryAction();

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon-lg"
          disabled={isPending}
          aria-label={`Xoá ${category.name}`}
        >
          <Trash2Icon aria-hidden />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Xoá danh mục “{category.name}”?</AlertDialogTitle>
          <AlertDialogDescription>
            Nếu danh mục đã có giao dịch, nó sẽ được lưu trữ để giữ lịch sử; bạn có thể
            khôi phục lại sau. Ngân sách của danh mục cũng bị bỏ.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Huỷ</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={() => run(() => removeCategory(category.id))}
          >
            Xoá
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export function RestoreCategoryButton({ category }: { category: Category }) {
  const { isPending, run } = useCategoryAction();

  return (
    <Button
      variant="ghost"
      size="icon-lg"
      disabled={isPending}
      aria-label={`Khôi phục ${category.name}`}
      onClick={() => run(() => restoreCategory(category.id))}
    >
      <ArchiveRestoreIcon aria-hidden />
    </Button>
  );
}
