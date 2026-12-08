-- Mad Munch POS prototype migration
-- Safe to run more than once. This does not rename or replace existing POS tables.

begin;

-- Menu Engineering needs a per-serving ingredient/food cost.
alter table public.menu_items
  add column if not exists food_cost numeric(12,2);

-- Store restaurant settings as key/value rows without changing existing menu/order connections.
create table if not exists public.app_settings (
  setting_key text primary key,
  setting_value text not null default '',
  updated_at timestamptz not null default now()
);

alter table public.app_settings enable row level security;

-- Admin-only access. Existing guest/admin portal navigation and role records remain unchanged.
drop policy if exists "Admins can read app settings" on public.app_settings;
create policy "Admins can read app settings"
  on public.app_settings for select to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

drop policy if exists "Admins can insert app settings" on public.app_settings;
create policy "Admins can insert app settings"
  on public.app_settings for insert to authenticated
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

drop policy if exists "Admins can update app settings" on public.app_settings;
create policy "Admins can update app settings"
  on public.app_settings for update to authenticated
  using (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ))
  with check (exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  ));

grant select, insert, update on public.app_settings to authenticated;

-- Enable database change events for live reports/menu ranking when a table is not
-- already included in the Supabase Realtime publication.
do $$
declare
  table_name text;
begin
  foreach table_name in array array['orders', 'order_items', 'menu_items'] loop
    if to_regclass('public.' || table_name) is not null
       and not exists (
         select 1 from pg_publication_tables
         where pubname = 'supabase_realtime'
           and schemaname = 'public'
           and tablename = table_name
       ) then
      execute format('alter publication supabase_realtime add table public.%I', table_name);
    end if;
  end loop;
end $$;

commit;

-- After running this migration:
-- 1. In Supabase Auth > URL Configuration, add the Live Server URL ending in /reset-password.html.
-- 2. The current browser checkout calls the send-paid-invoice Edge Function immediately after
--    create_pos_order succeeds. The deployed function must be updated server-side to accept
--    newly created unpaid orders and create its invoice_email_logs row idempotently.
--    The original Edge Function source is not included in the uploaded ZIP, so do not replace
--    its authentication secret or deploy a guessed replacement.

-- Return only aggregate bestselling item IDs/counts to signed-in users.
-- Guests do not receive access to other customers' order rows.
create or replace function public.get_guest_menu_bestsellers()
returns table (menu_item_id text, sold_count bigint)
language sql
security definer
set search_path = public
as $$
  select oi.menu_item_id::text, sum(coalesce(oi.quantity, 0))::bigint
  from public.order_items oi
  join public.orders o on o.id = oi.order_id
  where auth.uid() is not null
    and lower(coalesce(o.status, '')) = 'completed'
    and oi.menu_item_id is not null
  group by oi.menu_item_id
  order by sum(coalesce(oi.quantity, 0)) desc;
$$;

revoke all on function public.get_guest_menu_bestsellers() from public;
grant execute on function public.get_guest_menu_bestsellers() to authenticated;
