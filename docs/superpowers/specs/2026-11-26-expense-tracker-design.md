# Personal Expense Tracker — Design & Plan

## Context

Greenfield app. Purpose: the user's own daily expense tracking **and** a production-grade
portfolio piece for freelance work. Mainly used on a phone, data must sync across devices
(account + cloud). Decided in conversation:

- Stack **A**: Next.js (App Router, TS strict) + Supabase (Postgres, Auth, RLS), deploy on Vercel.
- Auth: **Google OAuth** via Supabase, session in httpOnly cookies (`@supabase/ssr`).
- Currency: **VND only** → amounts stored as `bigint` integers (no decimals, no float).
- V1 features: transactions CRUD + categories, monthly summary + charts, per-category budgets,
  income + a single overall balance (no multiple wallets).
- Online only in V1 (clear error state when offline); offline sync is a non-goal.

**Non-goals V1:** multiple wallets/transfers, multi-currency, offline sync, recurring
transactions, receipts/photos, shared/family accounts, bank import.
**Anti-goals:** adding an expense takes more than ~3 taps/10 s on a phone; any user able to
read another user's data.

## Architecture

- **Rendering:** Server Components read data (per-request, no caching of user data);
  mutations via **Server Actions** validated with **Zod**, then `revalidatePath`.
  No client state library — URL search params hold the selected month/filters.
- **Security:** RLS on every table (`user_id = auth.uid()` for select/insert/update/delete);
  Server Actions re-validate input; DB `CHECK` constraints as last line. Only the anon/publishable
  key reaches the client; no service-role key in the app. Errors shown to users are generic,
  details only in server logs. `middleware`/proxy refreshes the Supabase session and guards
  routes except `/login` and `/auth/callback`.
- **Time:** month boundaries computed in `Asia/Ho_Chi_Minh`; `occurred_on` is a `date`.

### Data model (Supabase migrations)

- `categories(id uuid, user_id, name text 1–50, kind 'expense'|'income', color, icon,
archived_at null, created_at)` — unique `(user_id, kind, lower(name))`. Default categories
  seeded by trigger on `auth.users` insert. Archive instead of delete when transactions exist.
- `transactions(id, user_id, kind, amount bigint > 0, category_id fk, occurred_on date,
note text ≤ 500, created_at, updated_at)` — index `(user_id, occurred_on desc)`.
  Trigger/constraint ensures transaction kind matches category kind.
- `budgets(id, user_id, category_id, amount bigint > 0)` — unique `(user_id, category_id)`;
  _my call:_ one monthly limit per expense category that applies every month until changed
  (no per-month history in V1).
- SQL function `monthly_summary(month date)` (security invoker, RLS applies) returning totals
  per category + income/expense totals, so aggregation happens in Postgres, not the client.
- Balance = sum(income) − sum(expense) over all time.

### Screens (mobile-first, bottom nav, accessible)

- `/login` — Google sign-in button.
- `/` Dashboard — month switcher, income / expense / balance, spending by category
  (donut/bar), budget progress bars (warn ≥ 80 %, over at > 100 %), vs previous month.
- `/transactions` — list grouped by day for selected month, filter by kind/category,
  edit/delete (delete with confirm). Floating **+** opens quick-add sheet
  (amount with numeric keypad + VND formatting, category chips, date defaults today, note).
- `/categories` — add/rename/recolor/archive.
- `/budgets` — set/clear limit per expense category.
- Every screen: loading (skeleton via `loading.tsx`), empty, error (`error.tsx`) states.

### Dependencies (to vet at install time)

`@supabase/supabase-js`, `@supabase/ssr` (required for auth/db); `zod` (validation);
Tailwind CSS + shadcn/ui (copied components on Radix → accessible dialogs/sheets, no runtime lib
lock-in); `recharts` (via shadcn chart; only loaded on dashboard). Dev: Vitest, Playwright,
Supabase CLI (local DB needs **Docker**).

## Implementation steps (milestones; each ends usable + tested)

0. Move session to `D:\MOOSE\Front-end\Projects\expense-tracker` (proposed), `git init`,
   scaffold Next.js (TS, ESLint, Tailwind, App Router), Prettier, shadcn init, Vitest, Playwright.
   Write spec to `docs/superpowers/specs/2026-11-26-expense-tracker-design.md`.
1. Supabase local setup + migrations (tables, RLS, seed trigger, summary fn) + generated types.
   SQL tests for RLS (user A cannot read/write user B) via Supabase local.
2. Auth: Supabase server/browser clients, middleware session refresh + route guard,
   `/login`, `/auth/callback`, sign out.
3. Transactions + categories: Server Actions + Zod schemas, list, quick-add sheet, edit/delete,
   categories page. Utils: `parseVnd`/`formatVnd`, `monthRange(tz)` with unit tests.
4. Dashboard: monthly summary, balance, chart, month navigation.
5. Budgets: page + progress on dashboard, unit tests for budget status logic.
6. Polish: a11y pass (keyboard, labels, focus), responsive check 375px→desktop, PWA manifest
   (installable only, no offline), README (setup, env vars, decisions), `.env.example`.
7. Deploy: Supabase cloud project + Vercel; user configures Google OAuth client in Google
   Cloud Console and Supabase dashboard (I give exact steps; secrets never committed).

Commits: one per milestone (only when you ask, per your Git rules).

## Verification

- `vitest run` — money parsing/formatting, month range across timezone edges, budget status.
- RLS tests against local Supabase — cross-user access denied for every table/op.
- Playwright E2E (mobile viewport) on local Supabase: sign in (test session created via local
  admin API in a test-only setup file, never in app code), add/edit/delete transaction, totals
  update, budget warning appears, empty/error states.
- Manual: run `npm run dev`, check in browser pane at 375px; Lighthouse a11y ≥ 95.

## Risks / open items

- Supabase local requires Docker Desktop installed on Windows.
- Google OAuth setup needs your Google Cloud account (manual step).
- Supabase free tier pauses inactive projects after ~1 week of no use.
- Scope of all 4 features is ~2× the minimal app; milestones 3 → 4 → 5 keep it usable early.

## Decisions made during implementation (2026-11-27)

- UI language: Vietnamese, hard-coded (no i18n library). Code, comments and docs stay English.
- No `recharts`: the category breakdown uses CSS bars. A share-of-total view reads well as
  bars, is accessible by default and avoids ~100 KB of client JS. Revisit for time-series charts.
- No `icon` column on categories (color is enough for V1).
- Kind/owner consistency is enforced by composite foreign keys
  `(category_id, user_id, kind) → categories(id, user_id, kind)` instead of triggers.
- Next.js 16 runs with Cache Components: the app shell is static and request-specific
  parts (user menu, page data) stream inside Suspense.
- Forms submit through `onSubmit` + `useActionState` so typed values survive validation
  errors (React resets uncontrolled fields after a form `action`).
