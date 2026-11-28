import { Suspense } from "react";

import { BottomNav } from "@/components/bottom-nav";
import { UserMenu } from "@/components/user-menu";

/**
 * Static app shell. Request-specific parts (user menu, page data) stream inside Suspense
 * boundaries. Auth is enforced by the proxy, by `requireUser()` in every data access and
 * by RLS in the database, so the shell itself does not need to block on the session.
 */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="flex flex-1 flex-col">
      <header className="sticky top-0 z-30 border-b bg-background/95 pt-[env(safe-area-inset-top)] backdrop-blur supports-backdrop-filter:bg-background/80">
        <div className="mx-auto flex h-14 max-w-2xl items-center justify-between gap-3 px-4">
          <span className="font-semibold">Sổ chi tiêu</span>
          <Suspense fallback={<span className="size-9" aria-hidden />}>
            <UserMenu />
          </Suspense>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-6 px-4 pt-4 pb-[calc(8rem+env(safe-area-inset-bottom))]">
        {children}
      </main>

      <BottomNav />
    </div>
  );
}
