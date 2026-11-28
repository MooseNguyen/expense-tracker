import type { Metadata } from "next";

import {
  RemoveCategoryButton,
  RestoreCategoryButton,
} from "@/components/categories/category-actions";
import { CategoryDialog } from "@/components/categories/category-dialog";
import { EmptyState } from "@/components/empty-state";
import { getCategories, type Category } from "@/lib/data";
import type { TransactionKind } from "@/lib/validation";

export const metadata: Metadata = { title: "Danh mục" };

const SECTIONS: { kind: TransactionKind; title: string }[] = [
  { kind: "expense", title: "Chi tiêu" },
  { kind: "income", title: "Thu nhập" },
];

function CategoryRow({ category }: { category: Category }) {
  return (
    <li className="flex min-h-14 items-center gap-3 px-4 py-1">
      <span
        aria-hidden
        className="size-3 shrink-0 rounded-full"
        style={{ backgroundColor: category.color }}
      />
      <span className="flex-1 truncate">{category.name}</span>
      {category.archived_at ? (
        <RestoreCategoryButton category={category} />
      ) : (
        <>
          <CategoryDialog mode="edit" category={category} />
          <RemoveCategoryButton category={category} />
        </>
      )}
    </li>
  );
}

export default async function CategoriesPage() {
  const categories = await getCategories();
  const archived = categories.filter((category) => category.archived_at);

  return (
    <>
      <h1 className="text-xl font-semibold">Danh mục</h1>

      {SECTIONS.map(({ kind, title }) => {
        const active = categories.filter(
          (category) => category.kind === kind && !category.archived_at,
        );
        return (
          <section
            key={kind}
            aria-labelledby={`section-${kind}`}
            className="flex flex-col gap-3"
          >
            <div className="flex items-center justify-between">
              <h2 id={`section-${kind}`} className="font-medium">
                {title}
              </h2>
              <CategoryDialog mode="create" kind={kind} />
            </div>
            {active.length === 0 ? (
              <EmptyState title="Chưa có danh mục">
                Bấm “Thêm” để tạo danh mục.
              </EmptyState>
            ) : (
              <ul className="divide-y rounded-xl border bg-card">
                {active.map((category) => (
                  <CategoryRow key={category.id} category={category} />
                ))}
              </ul>
            )}
          </section>
        );
      })}

      {archived.length > 0 ? (
        <section aria-labelledby="section-archived" className="flex flex-col gap-3">
          <h2 id="section-archived" className="font-medium text-muted-foreground">
            Đã lưu trữ
          </h2>
          <ul className="divide-y rounded-xl border bg-card text-muted-foreground">
            {archived.map((category) => (
              <CategoryRow key={category.id} category={category} />
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
