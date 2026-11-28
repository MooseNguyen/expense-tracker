"use client";

import { useActionState, useTransition } from "react";
import { toast } from "sonner";

import { clearBudget, saveBudget } from "@/app/(app)/budgets/actions";
import { AmountInput } from "@/components/amount-input";
import { FieldError } from "@/components/field-error";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { useActionFeedback } from "@/hooks/use-action-feedback";
import { idleState } from "@/lib/action-state";

type BudgetFormProps = { categoryId: string; categoryName: string; amount?: number };

export function BudgetForm({ categoryId, categoryName, amount }: BudgetFormProps) {
  const [state, formAction, isSaving] = useActionState(saveBudget, idleState);
  const [, startSave] = useTransition();
  const [isClearing, startClear] = useTransition();
  useActionFeedback(state);

  const fieldErrors = state.status === "error" ? state.fieldErrors : undefined;
  const inputId = `budget-${categoryId}`;

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        const formData = new FormData(event.currentTarget);
        startSave(() => formAction(formData));
      }}
      className="flex flex-col gap-2"
      noValidate
    >
      <input type="hidden" name="categoryId" value={categoryId} />
      <Label htmlFor={inputId} className="sr-only">
        Ngân sách tháng cho {categoryName}
      </Label>
      <div className="flex items-start gap-2">
        <div className="flex-1">
          <AmountInput
            // Re-mount when the saved amount changes so the input shows the stored value.
            key={amount ?? "none"}
            id={inputId}
            name="amount"
            defaultAmount={amount}
            placeholder="Chưa đặt"
            className="h-11 text-base font-medium"
            aria-invalid={Boolean(fieldErrors?.amount)}
            aria-describedby={fieldErrors?.amount ? `${inputId}-error` : undefined}
          />
        </div>
        <Button
          type="submit"
          size="lg"
          className="h-11"
          disabled={isSaving || isClearing}
        >
          Lưu
        </Button>
      </div>
      <FieldError id={`${inputId}-error`} errors={fieldErrors?.amount} />
      {amount ? (
        <Button
          type="button"
          variant="link"
          size="sm"
          className="self-start px-0"
          disabled={isSaving || isClearing}
          onClick={() =>
            startClear(async () => {
              const result = await clearBudget(categoryId);
              if (result.status === "success") toast.success(result.message);
              if (result.status === "error") toast.error(result.message);
            })
          }
        >
          Bỏ ngân sách
        </Button>
      ) : null}
    </form>
  );
}
