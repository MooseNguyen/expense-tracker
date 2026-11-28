"use client";

import { useState, type ComponentProps } from "react";

import { Input } from "@/components/ui/input";
import { formatAmountInput, MAX_AMOUNT } from "@/lib/money";
import { cn } from "@/lib/utils";

type AmountInputProps = Omit<
  ComponentProps<"input">,
  "value" | "defaultValue" | "onChange"
> & {
  defaultAmount?: number;
};

/** Numeric keypad on mobile, groups thousands while typing ("1500000" → "1.500.000"). */
export function AmountInput({ defaultAmount, className, ...props }: AmountInputProps) {
  const [value, setValue] = useState(
    defaultAmount ? formatAmountInput(defaultAmount) : "",
  );

  return (
    <div className="relative">
      <Input
        {...props}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        value={value}
        onChange={(event) => {
          const digits = event.target.value.replace(/\D/g, "").replace(/^0+/, "");
          const amount = Math.min(Number(digits || 0), MAX_AMOUNT);
          setValue(digits ? formatAmountInput(amount) : "");
        }}
        className={cn(
          "h-12 pr-10 text-right text-2xl font-semibold tabular-nums",
          className,
        )}
      />
      <span
        aria-hidden
        className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground"
      >
        ₫
      </span>
    </div>
  );
}
