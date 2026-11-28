-- Initial schema: categories, transactions, budgets.
-- Security model: every row belongs to auth.users(id); RLS restricts all access to the owner.
-- Amounts are whole VND stored as bigint (no fractional currency units).

create type public.transaction_kind as enum ('expense', 'income');

-- ---------------------------------------------------------------------------
-- Shared helpers
-- ---------------------------------------------------------------------------

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- categories
-- ---------------------------------------------------------------------------

create table public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 50),
  kind public.transaction_kind not null,
  color text not null default '#64748b' check (color ~ '^#[0-9a-f]{6}$'),
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  -- Target of the composite foreign keys below: guarantees a transaction/budget uses a
  -- category of the same owner and the same kind.
  unique (id, user_id, kind)
);

create unique index categories_user_kind_name_key
  on public.categories (user_id, kind, lower(name));

-- ---------------------------------------------------------------------------
-- transactions
-- ---------------------------------------------------------------------------

create table public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind public.transaction_kind not null,
  amount bigint not null check (amount > 0 and amount <= 999999999999),
  category_id uuid not null,
  occurred_on date not null,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (category_id, user_id, kind)
    references public.categories (id, user_id, kind) on delete restrict
);

create index transactions_user_occurred_on_idx
  on public.transactions (user_id, occurred_on desc, created_at desc);
create index transactions_category_id_idx on public.transactions (category_id);

create trigger transactions_set_updated_at
  before update on public.transactions
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- budgets: one monthly limit per expense category, applied to every month.
-- ---------------------------------------------------------------------------

create table public.budgets (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  category_id uuid not null,
  kind public.transaction_kind not null default 'expense' check (kind = 'expense'),
  amount bigint not null check (amount > 0 and amount <= 999999999999),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, category_id),
  foreign key (category_id, user_id, kind)
    references public.categories (id, user_id, kind) on delete cascade
);

create index budgets_category_id_idx on public.budgets (category_id);

create trigger budgets_set_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.categories enable row level security;
alter table public.transactions enable row level security;
alter table public.budgets enable row level security;

-- `(select auth.uid())` is evaluated once per statement instead of once per row.
create policy "Owner can read categories" on public.categories
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owner can insert categories" on public.categories
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owner can update categories" on public.categories
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Owner can delete categories" on public.categories
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Owner can read transactions" on public.transactions
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owner can insert transactions" on public.transactions
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owner can update transactions" on public.transactions
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Owner can delete transactions" on public.transactions
  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "Owner can read budgets" on public.budgets
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Owner can insert budgets" on public.budgets
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Owner can update budgets" on public.budgets
  for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Owner can delete budgets" on public.budgets
  for delete to authenticated using ((select auth.uid()) = user_id);

-- Defense in depth: anonymous clients get no table privileges at all.
revoke all on public.categories, public.transactions, public.budgets from anon;
grant select, insert, update, delete
  on public.categories, public.transactions, public.budgets to authenticated;

-- ---------------------------------------------------------------------------
-- Aggregations (security invoker: RLS of the caller applies)
-- ---------------------------------------------------------------------------

-- Totals per category for transactions in [p_from, p_to).
create function public.category_totals(p_from date, p_to date)
returns table (category_id uuid, kind public.transaction_kind, total bigint)
language sql
stable
security invoker
set search_path = ''
as $$
  select t.category_id, t.kind, sum(t.amount)::bigint as total
  from public.transactions t
  where t.user_id = (select auth.uid())
    and t.occurred_on >= p_from
    and t.occurred_on < p_to
  group by t.category_id, t.kind;
$$;

-- All-time balance: income minus expense.
create function public.get_balance()
returns bigint
language sql
stable
security invoker
set search_path = ''
as $$
  select coalesce(
    sum(case when t.kind = 'income' then t.amount else -t.amount end),
    0
  )::bigint
  from public.transactions t
  where t.user_id = (select auth.uid());
$$;

revoke execute on function public.category_totals(date, date) from public, anon;
revoke execute on function public.get_balance() from public, anon;
grant execute on function public.category_totals(date, date) to authenticated;
grant execute on function public.get_balance() to authenticated;
revoke execute on function public.set_updated_at() from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- Default categories for every new user
-- ---------------------------------------------------------------------------

create function public.create_default_categories()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.categories (user_id, name, kind, color)
  values
    (new.id, 'Ăn uống', 'expense', '#f97316'),
    (new.id, 'Đi lại', 'expense', '#0ea5e9'),
    (new.id, 'Mua sắm', 'expense', '#a855f7'),
    (new.id, 'Hoá đơn', 'expense', '#ef4444'),
    (new.id, 'Giải trí', 'expense', '#ec4899'),
    (new.id, 'Sức khoẻ', 'expense', '#22c55e'),
    (new.id, 'Khác', 'expense', '#64748b'),
    (new.id, 'Lương', 'income', '#16a34a'),
    (new.id, 'Thưởng', 'income', '#eab308'),
    (new.id, 'Khác', 'income', '#64748b');
  return new;
end;
$$;

revoke execute on function public.create_default_categories() from public, anon, authenticated;

create trigger on_auth_user_created_default_categories
  after insert on auth.users
  for each row execute function public.create_default_categories();
