import { LogOutIcon } from "lucide-react";

import { signOut } from "@/app/login/actions";
import { Button } from "@/components/ui/button";
import { requireUser } from "@/lib/auth";

export async function UserMenu() {
  const user = await requireUser();

  return (
    <form action={signOut} className="flex items-center gap-2">
      {user.email ? (
        <span className="hidden truncate text-sm text-muted-foreground sm:inline">
          {user.email}
        </span>
      ) : null}
      <Button type="submit" variant="ghost" size="icon-lg" aria-label="Đăng xuất">
        <LogOutIcon aria-hidden />
      </Button>
    </form>
  );
}
