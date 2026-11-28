"use client";

import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import type { Category, Transaction } from "@/lib/data";

import { TransactionForm } from "./transaction-form";

type TransactionSheetProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  categories: Category[];
  transaction?: Transaction;
};

export function TransactionSheet({
  open,
  onOpenChange,
  categories,
  transaction,
}: TransactionSheetProps) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[90dvh] max-w-2xl overflow-y-auto rounded-t-2xl"
      >
        <SheetHeader>
          <SheetTitle>{transaction ? "Sửa giao dịch" : "Thêm giao dịch"}</SheetTitle>
          <SheetDescription className="sr-only">
            Nhập số tiền, chọn danh mục và ngày của giao dịch.
          </SheetDescription>
        </SheetHeader>
        {/* Keyed so each opening starts from fresh form state. */}
        <TransactionForm
          key={transaction?.id ?? "new"}
          categories={categories}
          transaction={transaction}
          onDone={() => onOpenChange(false)}
        />
      </SheetContent>
    </Sheet>
  );
}
