# Sổ chi tiêu — personal expense tracker

Mobile-first web app to record income and expenses in VND, review monthly totals per
category and keep spending within per-category budgets. Data is per user and synced
through Supabase; sign-in is Google only.

**Stack:** Next.js 16 (App Router, Cache Components, Server Actions) · TypeScript (strict) ·
Supabase (Postgres, Auth, Row Level Security) · Tailwind CSS 4 + shadcn/ui (Radix) · Zod ·
Vitest · Playwright.

Design and decisions: [`docs/superpowers/specs/2026-11-26-expense-tracker-design.md`](docs/superpowers/specs/2026-11-26-expense-tracker-design.md).

## Requirements

- Node.js 22+ and npm
- Docker Desktop (for the local Supabase stack)
- A Google Cloud OAuth client (Web application) for sign-in

## Local setup

```bash
npm install
npm run db:start          # starts local Supabase, applies migrations, prints URLs and keys
cp .env.example .env.local
```

1. Fill `.env.local` with the **API URL** and **publishable key** printed by `npm run db:start`
   (also available via `npx supabase status`).
2. Google sign-in locally: in Google Cloud Console create an OAuth client (Web application)
   with the authorized redirect URI `http://127.0.0.1:54321/auth/v1/callback`, then create
   `supabase/.env` (git-ignored):
   ```
   SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=...
   SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=...
   ```
   and restart: `npm run db:stop && npm run db:start`.
3. `npm run dev` and open http://localhost:3000.

## Environment variables

| Name                                                  | Where                | Purpose                                                                          |
| ----------------------------------------------------- | -------------------- | -------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_SUPABASE_URL`                            | `.env.local`, Vercel | Supabase API URL (public)                                                        |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`                | `.env.local`, Vercel | Publishable (anon) key; safe in the browser because RLS protects data            |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` / `_SECRET` | `supabase/.env`      | Google OAuth for the **local** Supabase stack only                               |
| `E2E_SUPABASE_SECRET_KEY`                             | `.env.test.local`    | Local secret (service role) key, used only by the E2E setup to create test users |

No server secret is used by the app itself. Never put a secret/service-role key in a
`NEXT_PUBLIC_*` variable.

## Scripts

| Script                                      | What it does                                                                 |
| ------------------------------------------- | ---------------------------------------------------------------------------- |
| `npm run dev` / `build` / `start`           | Next.js                                                                      |
| `npm run lint` · `typecheck` · `format`     | ESLint · `tsc --noEmit` · Prettier                                           |
| `npm test`                                  | Unit tests (Vitest): money parsing, dates/timezone, budget logic, validation |
| `npm run db:start` · `db:stop` · `db:reset` | Local Supabase; `db:reset` re-applies migrations                             |
| `npm run db:test`                           | pgTAP tests for RLS and constraints (`supabase/tests`)                       |
| `npm run db:types`                          | Regenerate `src/lib/supabase/database.types.ts` after a migration            |
| `npm run test:e2e`                          | Playwright on a mobile viewport against the local stack                      |

### End-to-end tests

Requires `npm run db:start`. Create `.env.test.local` with the local **secret key** from
`npx supabase status`:

```
E2E_SUPABASE_SECRET_KEY=...
```

The setup refuses to run against anything but `localhost`/`127.0.0.1`. It creates a fresh
user through the admin API and signs in with a password, because Google OAuth cannot be
automated. The local stack keeps the Email provider enabled for this; the app has no
password UI.

## Deployment (Supabase cloud + Vercel)

1. Create a Supabase project. Link and push the schema:
   `npx supabase link --project-ref <ref>` then `npx supabase db push`.
2. Supabase dashboard → Authentication:
   - Providers: enable **Google** (client ID/secret from a production OAuth client whose
     redirect URI is `https://<ref>.supabase.co/auth/v1/callback`); **disable Email**.
   - URL configuration: Site URL `https://<your-domain>`, redirect URLs
     `https://<your-domain>/auth/callback` (add preview URLs if needed).
3. Vercel: import the repo, set `NEXT_PUBLIC_SUPABASE_URL` and
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, deploy.

Note: free Supabase projects pause after a period of inactivity.

## Architecture notes

- **Security layers:** the proxy (`src/proxy.ts`) refreshes the session cookie and redirects
  signed-out users (UX only). Every data access calls `requireUser()` (JWT verified with
  `getClaims`). Postgres RLS restricts every table to `auth.uid()`, and composite foreign keys
  guarantee a transaction/budget can only use the same user's category of the same kind.
  Server Actions validate input with Zod; DB `CHECK` constraints are the last line.
- **Sessions** live in httpOnly cookies via `@supabase/ssr`; there is no Supabase client in
  the browser, so tokens are never readable by JavaScript.
- **Money** is whole VND stored as `bigint`; parsing/formatting is in `src/lib/money.ts`.
- **Months** are computed in `Asia/Ho_Chi_Minh` (`src/lib/dates.ts`) and stored as `date`, so
  a transaction at 00:30 on the 1st never lands in the previous month.
- **Aggregation** happens in Postgres (`category_totals`, `get_balance`, security invoker),
  not by loading all rows into the app.
- **Errors:** database details are logged server-side; users see generic Vietnamese messages.
