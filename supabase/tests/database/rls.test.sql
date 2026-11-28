-- RLS and constraint tests. Run with `npm run db:test` (requires `npm run db:start`).
begin;
create extension if not exists pgtap with schema extensions;

select plan(22);

-- Two users; the signup trigger gives each of them the default categories.
insert into auth.users (id, email)
values
  ('00000000-0000-0000-0000-00000000000a', 'a@test.local'),
  ('00000000-0000-0000-0000-00000000000b', 'b@test.local');

select is(
  (select count(*)::int from public.categories
   where user_id = '00000000-0000-0000-0000-00000000000a'),
  10,
  'signup trigger seeds 10 default categories'
);

-- Fixture rows owned by user B (inserted as superuser, bypassing RLS).
-- A category with a known id simulates an attacker who learned B's category id.
insert into public.categories (id, user_id, name, kind)
values ('00000000-0000-0000-0000-0000000000c1', '00000000-0000-0000-0000-00000000000b', 'Known id', 'expense');

insert into public.transactions (id, user_id, kind, amount, category_id, occurred_on)
select '00000000-0000-0000-0000-0000000000b1', user_id, 'expense', 50000, id, '2026-11-10'
from public.categories
where user_id = '00000000-0000-0000-0000-00000000000b' and name = 'Ăn uống';

insert into public.budgets (user_id, category_id, amount)
select user_id, id, 2000000
from public.categories
where user_id = '00000000-0000-0000-0000-00000000000b' and name = 'Ăn uống';

-- Act as user A.
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-00000000000a","role":"authenticated"}', true);

select is((select count(*)::int from public.categories), 10, 'A sees only own categories');
select is((select count(*)::int from public.transactions), 0, 'A cannot read B transactions');
select is((select count(*)::int from public.budgets), 0, 'A cannot read B budgets');

-- Writes against B's rows silently affect nothing under RLS.
update public.transactions set amount = 1 where id = '00000000-0000-0000-0000-0000000000b1';
delete from public.transactions where id = '00000000-0000-0000-0000-0000000000b1';
delete from public.categories where user_id = '00000000-0000-0000-0000-00000000000b';
delete from public.budgets where user_id = '00000000-0000-0000-0000-00000000000b';

select throws_ok(
  $$ insert into public.categories (user_id, name, kind)
     values ('00000000-0000-0000-0000-00000000000b', 'Hack', 'expense') $$,
  '42501', null, 'A cannot insert a category for B'
);

select throws_ok(
  $$ insert into public.transactions (kind, amount, category_id, occurred_on)
     values ('expense', 1000, '00000000-0000-0000-0000-0000000000c1', '2026-11-11') $$,
  '23503', null, 'A cannot use B category even with its id (composite FK)'
);

select throws_ok(
  $$ insert into public.budgets (category_id, amount)
     values ('00000000-0000-0000-0000-0000000000c1', 1000) $$,
  '23503', null, 'A cannot budget B category even with its id (composite FK)'
);

-- Own data works and defaults user_id from the JWT.
select lives_ok(
  $$ insert into public.transactions (kind, amount, category_id, occurred_on)
     select 'expense', 30000, id, '2026-11-05' from public.categories
     where name = 'Ăn uống' $$,
  'A can insert own transaction'
);

select lives_ok(
  $$ insert into public.transactions (kind, amount, category_id, occurred_on)
     select 'income', 10000000, id, '2026-11-01' from public.categories
     where name = 'Lương' $$,
  'A can insert own income'
);

select throws_ok(
  $$ insert into public.transactions (kind, amount, category_id, occurred_on)
     select 'income', 1000, id, '2026-11-05' from public.categories
     where name = 'Ăn uống' $$,
  '23503', null, 'transaction kind must match category kind'
);

select throws_ok(
  $$ insert into public.transactions (kind, amount, category_id, occurred_on)
     select 'expense', 0, id, '2026-11-05' from public.categories where name = 'Ăn uống' $$,
  '23514', null, 'amount must be positive'
);

select throws_ok(
  $$ update public.transactions set user_id = '00000000-0000-0000-0000-00000000000b' $$,
  '42501', null, 'A cannot move own transaction to B'
);

select throws_ok(
  $$ insert into public.budgets (category_id, kind, amount)
     select id, 'income', 1000 from public.categories where name = 'Lương' $$,
  '23514', null, 'budgets are only for expense categories'
);

select throws_ok(
  $$ insert into public.categories (name, kind) values ('ăn uống', 'expense') $$,
  '23505', null, 'category names are unique per user and kind, case-insensitive'
);

select throws_ok(
  $$ delete from public.categories where name = 'Ăn uống' $$,
  '23503', null, 'a category with transactions cannot be deleted'
);

select is(public.get_balance(), 9970000::bigint, 'balance = income - expense of own rows only');

select is(
  (select total from public.category_totals('2026-11-01', '2026-12-01') where kind = 'expense'),
  30000::bigint,
  'category_totals only counts own rows in range'
);

select is(
  (select count(*)::int from public.category_totals('2026-12-01', '2027-01-01')),
  0,
  'category_totals excludes rows outside the range'
);

-- Anonymous role has no access.
reset role;
set local role anon;
select throws_ok(
  $$ select * from public.transactions $$,
  '42501', null, 'anon has no table privileges'
);
select throws_ok(
  $$ select public.get_balance() $$,
  '42501', null, 'anon cannot call get_balance'
);

-- B's data is untouched by A's attempts.
reset role;
select is(
  (select amount from public.transactions where id = '00000000-0000-0000-0000-0000000000b1'),
  50000::bigint,
  'B transaction unchanged'
);
select is(
  (select count(*)::int from public.categories
   where user_id = '00000000-0000-0000-0000-00000000000b'),
  11,
  'B categories unchanged'
);

select * from finish();
rollback;
