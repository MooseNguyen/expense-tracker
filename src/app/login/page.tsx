import type { Metadata } from "next";
import { WalletIcon } from "lucide-react";
import { Suspense } from "react";

import { Button } from "@/components/ui/button";

import { signInWithGoogle } from "./actions";

export const metadata: Metadata = { title: "Đăng nhập" };

async function LoginError({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { error } = await searchParams;
  if (!error) return null;
  return (
    <p role="alert" className="text-sm text-destructive">
      Đăng nhập không thành công. Vui lòng thử lại.
    </p>
  );
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-8 px-6 py-12">
      <div className="flex flex-col items-center gap-3 text-center">
        <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
          <WalletIcon className="size-7" aria-hidden />
        </span>
        <h1 className="text-2xl font-semibold">Sổ chi tiêu</h1>
        <p className="max-w-xs text-sm text-muted-foreground">
          Ghi lại thu chi hằng ngày, xem tổng kết tháng và giữ chi tiêu trong ngân sách.
        </p>
      </div>

      <Suspense>
        <LoginError searchParams={searchParams} />
      </Suspense>

      <form action={signInWithGoogle} className="w-full max-w-xs">
        <Button type="submit" size="lg" className="h-11 w-full">
          Tiếp tục với Google
        </Button>
      </form>
    </main>
  );
}
