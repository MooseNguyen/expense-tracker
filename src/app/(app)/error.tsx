"use client";

import { Button } from "@/components/ui/button";

export default function AppError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-center gap-4 py-16 text-center">
      <h2 className="text-lg font-semibold">Không tải được dữ liệu</h2>
      <p className="max-w-xs text-sm text-muted-foreground">
        Có thể mạng đang chập chờn hoặc máy chủ đang bận. Vui lòng thử lại.
      </p>
      <Button onClick={reset} size="lg">
        Thử lại
      </Button>
    </div>
  );
}
