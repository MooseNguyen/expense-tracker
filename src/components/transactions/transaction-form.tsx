"use client";

import { useActionState, useState, useTransition } from "react";
import { toast } from "sonner";

import { deleteTransaction, saveTransaction } from "@/app/(app)/transactions/actions";
import { AmountInput } from "@/components/amount-input";
import { FieldError } from "@/components/field-error";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { idleState } from "@/lib/action-state";
import type { Category, Transaction } from "@/lib/data";
import { todayIso } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { TransactionKind } from "@/lib/validation";

const KIND_OPTIONS: { value: TransactionKind; label: string }[] = [
  { value: "expense", label: "Chi tiêu" },
  { value: "income", label: "Thu nhập" },
];

type TransactionFormProps = {
  categories: Category[];
  transaction?: Transaction;
  onDone: () => void;
};

export function TransactionForm({
  categories,
  transaction,
  onDone,
}: TransactionFormProps) {
  const [state, formAction, isSaving] = useActionState(saveTransaction, idleState);
  const [, startSave] = useTransition();
  const [isDeleting, startDelete] = useTransition();
  const [kind, setKind] = useState<TransactionKind>(transaction?.kind ?? "expense");
  useActionFeedback(state, onDone);

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  // Archived categories are hidden, except the one an existing transaction already uses.
  const visibleCategories = categories.filter(
    (category) =>
      category.kind === kind &&
      (!category.archived_at || category.id === transaction?.category_id),
  );
  const defaultCategoryId =
    transaction?.kind === kind ? transaction.category_id : visibleCategories[0]?.id;

  const handleDelete = () => {
    if (!transaction) return;
    startDelete(async () => {
      const result = await deleteTransaction(transaction.id);
      if (result.status === "success") {
        toast.success(result.message);
        onDone();
      } else if (result.status === "error") {
        toast.error(result.message);
      }
    });
  };

  return (
    <form
      // Submitting through onSubmit (not `action`) keeps the typed values when validation
      // fails; React resets uncontrolled fields after every form action.
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startSave(() => formAction(formData));
      }}
      className="flex flex-col gap-5 px-4 pb-4"
      noValidate
    >
      {transaction ? <input type="hidden" name="id" value={transaction.id} /> : null}

      <fieldset>
        <legend className="sr-only">Loại giao dịch</legend>
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
          {KIND_OPTIONS.map((option) => (
            <label
              key={option.value}
              className={cn(
                "flex h-10 cursor-pointer items-center justify-center rounded-md text-sm font-medium has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                kind === option.value
                  ? "bg-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <input
                type="radio"
                name="kind"
                value={option.value}
                checked={kind === option.value}
                onChange={() => setKind(option.value)}
                className="sr-only"
              />
              {option.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Label htmlFor="amount">Số tiền</Label>
        <AmountInput
          id="amount"
          name="amount"
          required
          autoFocus={!transaction}
          defaultAmount={transaction?.amount}
          placeholder="0"
          aria-invalid={Boolean(fieldErrors?.amount)}
          aria-describedby={fieldErrors?.amount ? "amount-error" : undefined}
        />
        <FieldError id="amount-error" errors={fieldErrors?.amount} />
      </div>

      <fieldset
        className="flex flex-col gap-2"
        aria-describedby={fieldErrors?.categoryId ? "category-error" : undefined}
      >
        <legend className="mb-2 text-sm font-medium">Danh mục</legend>
        {visibleCategories.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Chưa có danh mục {kind === "expense" ? "chi tiêu" : "thu nhập"}. Hãy thêm
            trong mục Danh mục.
          </p>
        ) : (
          // `key` resets the default selection when the kind changes.
          <div key={kind} className="flex flex-wrap gap-2">
            {visibleCategories.map((category) => (
              <label
                key={category.id}
                className="flex min-h-10 cursor-pointer items-center gap-2 rounded-full border px-3 text-sm has-checked:border-primary has-checked:bg-primary/10 has-focus-visible:ring-3 has-focus-visible:ring-ring/50"
              >
                <input
                  type="radio"
                  name="categoryId"
                  value={category.id}
                  defaultChecked={category.id === defaultCategoryId}
                  className="sr-only"
                />
                <span
                  aria-hidden
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: category.color }}
                />
                {category.name}
              </label>
            ))}
          </div>
        )}
        <FieldError id="category-error" errors={fieldErrors?.categoryId} />
      </fieldset>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <Label htmlFor="occurredOn">Ngày</Label>
          <Input
            id="occurredOn"
            name="occurredOn"
            type="date"
            required
            defaultValue={transaction?.occurred_on ?? todayIso()}
            className="h-11"
            aria-invalid={Boolean(fieldErrors?.occurredOn)}
            aria-describedby={fieldErrors?.occurredOn ? "date-error" : undefined}
          />
          <FieldError id="date-error" errors={fieldErrors?.occurredOn} />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="note">Ghi chú</Label>
          <Input
            id="note"
            name="note"
            maxLength={500}
            defaultValue={transaction?.note ?? ""}
            placeholder="Không bắt buộc"
            className="h-11"
            aria-invalid={Boolean(fieldErrors?.note)}
            aria-describedby={fieldErrors?.note ? "note-error" : undefined}
          />
          <FieldError id="note-error" errors={fieldErrors?.note} />
        </div>
      </div>

      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          size="lg"
          className="h-11"
          disabled={isSaving || isDeleting}
        >
          {isSaving ? "Đang lưu…" : transaction ? "Lưu thay đổi" : "Thêm giao dịch"}
        </Button>

        {transaction ? (
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                type="button"
                variant="destructive"
                size="lg"
                className="h-11"
                disabled={isSaving || isDeleting}
              >
                {isDeleting ? "Đang xoá…" : "Xoá giao dịch"}
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Xoá giao dịch này?</AlertDialogTitle>
                <AlertDialogDescription>
                  Giao dịch sẽ bị xoá vĩnh viễn và không thể khôi phục.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Huỷ</AlertDialogCancel>
                <AlertDialogAction variant="destructive" onClick={handleDelete}>
                  Xoá
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        ) : null}
      </div>
    </form>
  );
}
