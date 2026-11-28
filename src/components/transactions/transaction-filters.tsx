"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { Category } from "@/lib/data";
import { cn } from "@/lib/utils";

const ALL = "all";

const KIND_FILTERS = [
  { value: ALL, label: "Tất cả" },
  { value: "expense", label: "Chi" },
  { value: "income", label: "Thu" },
] as const;

/** Filters live in the URL so they survive reloads and can be shared/bookmarked. */
export function TransactionFilters({ categories }: { categories: Category[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const kind = searchParams.get("kind") ?? ALL;
  const categoryId = searchParams.get("category") ?? ALL;

  const update = (changes: Record<string, string>) => {
    const params = new URLSearchParams(searchParams.toString());
    Object.entries(changes).forEach(([key, value]) =>
      value === ALL ? params.delete(key) : params.set(key, value),
    );
    router.replace(`${pathname}?${params.toString()}`, { scroll: false });
  };

  const selectableCategories = categories.filter(
    (category) => kind === ALL || category.kind === kind,
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <div
        role="group"
        aria-label="Lọc theo loại"
        className="flex rounded-lg bg-muted p-1"
      >
        {KIND_FILTERS.map((option) => (
          <button
            key={option.value}
            type="button"
            aria-pressed={kind === option.value}
            onClick={() => update({ kind: option.value, category: ALL })}
            className={cn(
              "h-9 rounded-md px-3 text-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
              kind === option.value
                ? "bg-background font-medium shadow-sm"
                : "text-muted-foreground",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>

      <Select value={categoryId} onValueChange={(value) => update({ category: value })}>
        <SelectTrigger className="h-11 min-w-40 flex-1" aria-label="Lọc theo danh mục">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={ALL}>Mọi danh mục</SelectItem>
          {selectableCategories.map((category) => (
            <SelectItem key={category.id} value={category.id}>
              {category.name}
              {kind === ALL ? ` (${category.kind === "expense" ? "chi" : "thu"})` : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
