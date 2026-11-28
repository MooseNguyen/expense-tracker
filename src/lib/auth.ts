import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";

/**
 * Verifies the signed-in user for the current request (JWT validated via getClaims).
 * Cached per request so layouts and pages can both call it.
 */
export const requireUser = cache(async () => {
  // Auth is inherently per request; getClaims() also reads the clock to check expiry,
  // which Next.js rejects during (runtime) prerendering.
  await connection();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();

  if (error || !data?.claims) redirect("/login");

  return {
    id: data.claims.sub,
    email: typeof data.claims.email === "string" ? data.claims.email : null,
  };
});
