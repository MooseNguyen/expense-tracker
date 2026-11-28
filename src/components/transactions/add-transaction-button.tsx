"use client";

import { PlusIcon } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import type { Category } from "@/lib/data";

import { TransactionSheet } from "./transaction-sheet";

/** Floating action button that opens the quick-add sheet. */
export function AddTransactionButton({ categories }: { categories: Category[] }) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Button
        size="icon-lg"
        className="fixed right-4 bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-40 size-14 rounded-full shadow-lg"
        aria-label="Thêm giao dịch"
        onClick={() => setOpen(true)}
      >
        <PlusIcon className="size-6" aria-hidden />
      </Button>
      <TransactionSheet open={open} onOpenChange={setOpen} categories={categories} />
    </>
  );
}
