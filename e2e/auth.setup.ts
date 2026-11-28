import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { test as setup } from "@playwright/test";

const AUTH_FILE = "playwright/.auth/user.json";

function requireEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing ${name}; see README "End-to-end tests".`);
  return value;
}

/**
 * Creates a fresh test user in the LOCAL Supabase stack and stores its session cookies.
 * Google OAuth cannot be automated, so tests sign in with a password through the admin
 * API instead; the app itself has no password UI.
 */
setup("authenticate", async ({ context, baseURL }) => {
  const supabaseUrl = requireEnv("NEXT_PUBLIC_SUPABASE_URL");
  const publishableKey = requireEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY");
  const secretKey = requireEnv("E2E_SUPABASE_SECRET_KEY");

  const host = new URL(supabaseUrl).hostname;
  if (host !== "127.0.0.1" && host !== "localhost") {
    throw new Error("E2E setup only runs against a local Supabase stack.");
  }

  const email = `e2e-${Date.now()}@test.local`;
  const password = crypto.randomUUID();
  const admin = createClient(supabaseUrl, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (createError) throw createError;

  // Let @supabase/ssr produce the exact cookies the app expects.
  const cookies: { name: string; value: string }[] = [];
  const supabase = createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll: () => cookies,
      setAll: (toSet) => {
        toSet.forEach(({ name, value }) => {
          const existing = cookies.findIndex((cookie) => cookie.name === name);
          if (existing >= 0) cookies.splice(existing, 1);
          if (value) cookies.push({ name, value });
        });
      },
    },
  });
  const { error: signInError } = await supabase.auth.signInWithPassword({
    email,
    password,
  });
  if (signInError) throw signInError;

  await context.addCookies(
    cookies.map(({ name, value }) => ({
      name,
      value,
      url: baseURL,
      httpOnly: true,
      sameSite: "Lax" as const,
    })),
  );
  await context.storageState({ path: AUTH_FILE });
});
