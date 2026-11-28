"use client";

import { PencilIcon, PlusIcon } from "lucide-react";
import { useActionState, useState, useTransition } from "react";

import { saveCategory } from "@/app/(app)/categories/actions";
import { FieldError } from "@/components/field-error";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { idleState } from "@/lib/action-state";
import type { Category } from "@/lib/data";
import { CATEGORY_COLORS, type TransactionKind } from "@/lib/validation";

const COLOR_LABELS: Record<(typeof CATEGORY_COLORS)[number], string> = {
  "#f97316": "Cam",
  "#ef4444": "Đỏ",
  "#ec4899": "Hồng",
  "#a855f7": "Tím",
  "#6366f1": "Chàm",
  "#0ea5e9": "Xanh da trời",
  "#14b8a6": "Xanh ngọc",
  "#22c55e": "Xanh lá",
  "#16a34a": "Xanh lá đậm",
  "#eab308": "Vàng",
  "#64748b": "Xám",
};

type CategoryDialogProps =
  | { mode: "create"; kind: TransactionKind; category?: never }
  | { mode: "edit"; category: Category; kind?: never };

export function CategoryDialog(props: CategoryDialogProps) {
  const [open, setOpen] = useState(false);
  const isEdit = props.mode === "edit";

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {isEdit ? (
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label={`Sửa ${props.category.name}`}
          >
            <PencilIcon aria-hidden />
          </Button>
        ) : (
          <Button variant="outline" size="sm">
            <PlusIcon aria-hidden />
            Thêm
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{isEdit ? "Sửa danh mục" : "Thêm danh mục"}</DialogTitle>
          <DialogDescription className="sr-only">
            Đặt tên và chọn màu cho danh mục.
          </DialogDescription>
        </DialogHeader>
        {open ? <CategoryForm {...props} onDone={() => setOpen(false)} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function CategoryForm({
  category,
  kind,
  onDone,
}: CategoryDialogProps & { onDone: () => void }) {
  const [state, formAction, isPending] = useActionState(saveCategory, idleState);
  const [, startTransition] = useTransition();
  useActionFeedback(state, onDone);
  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const currentColor = category?.color ?? CATEGORY_COLORS[0];

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startTransition(() => formAction(formData));
      }}
      className="flex flex-col gap-4"
      noValidate
    >
      {category ? (
        <input type="hidden" name="id" value={category.id} />
      ) : (
        <input type="hidden" name="kind" value={kind} />
      )}

      <div className="flex flex-col gap-2">
        <Label htmlFor="category-name">Tên</Label>
        <Input
          id="category-name"
          name="name"
          required
          maxLength={50}
          defaultValue={category?.name}
          className="h-11"
          aria-invalid={Boolean(fieldErrors?.name)}
          aria-describedby={fieldErrors?.name ? "category-name-error" : undefined}
        />
        <FieldError id="category-name-error" errors={fieldErrors?.name} />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">Màu</legend>
        <div className="flex flex-wrap gap-2">
          {CATEGORY_COLORS.map((color) => (
            <label
              key={color}
              className="flex size-10 cursor-pointer items-center justify-center rounded-full ring-2 ring-transparent ring-offset-2 has-checked:ring-foreground has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                name="color"
                value={color}
                defaultChecked={color === currentColor}
                className="sr-only"
              />
              <span className="sr-only">{COLOR_LABELS[color]}</span>
              <span
                aria-hidden
                className="size-8 rounded-full"
                style={{ backgroundColor: color }}
              />
            </label>
          ))}
        </div>
        <FieldError id="category-color-error" errors={fieldErrors?.color} />
      </fieldset>

      <DialogFooter>
        <Button
          type="submit"
          size="lg"
          className="h-11 w-full sm:w-auto"
          disabled={isPending}
        >
          {isPending ? "Đang lưu…" : "Lưu"}
        </Button>
      </DialogFooter>
    </form>
  );
}
