-- =============================================================================
-- THE SWEET SPOT NAKURU — Initial Supabase Database Schema
-- Project: sweetspot (Postgres 17)
-- =============================================================================

-- 1. Enums
do $$ begin
  create type order_status as enum (
    'new',
    'mpesa_pending',
    'confirmed',
    'preparing',
    'sealed',
    'out_for_delivery',
    'delivered',
    'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_method as enum ('mpesa', 'cash', 'other');
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('pending', 'verified', 'failed', 'refunded');
exception when duplicate_object then null; end $$;

do $$ begin
  create type menu_category as enum ('cakes', 'berries', 'mixed-fruits', 'cocktails', 'bundles');
exception when duplicate_object then null; end $$;

do $$ begin
  create type customizer_group as enum ('base', 'cream', 'fruits', 'cookies', 'nuts');
exception when duplicate_object then null; end $$;

-- 2. Shared updated_at trigger function
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- 3. Settings & Admins
create table if not exists public.settings (
  key text primary key,
  value jsonb not null,
  is_public boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role text not null default 'owner' check (role in ('owner', 'staff', 'rider')),
  created_at timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.admins where user_id = auth.uid()
  );
$$;

-- 4. Rate Limiting (protects public order & lookup RPCs)
create table if not exists public.rate_limits (
  bucket text primary key,
  attempts integer not null default 1,
  window_start timestamptz not null default now()
);

create or replace function public.check_rate_limit(
  p_bucket text,
  p_max_attempts integer,
  p_window_seconds integer
)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.rate_limits%rowtype;
begin
  select * into v_row from public.rate_limits where bucket = p_bucket for update;

  if not found then
    insert into public.rate_limits (bucket, attempts, window_start)
    values (p_bucket, 1, now());
    return true;
  end if;

  if extract(epoch from (now() - v_row.window_start)) > p_window_seconds then
    update public.rate_limits
       set attempts = 1, window_start = now()
     where bucket = p_bucket;
    return true;
  end if;

  if v_row.attempts >= p_max_attempts then
    return false;
  end if;

  update public.rate_limits
     set attempts = attempts + 1
   where bucket = p_bucket;
  return true;
end;
$$;

-- 5. Delivery Zones (Nakuru & Campuses)
create table if not exists public.delivery_zones (
  id text primary key,
  label text not null,
  fee_kes integer not null check (fee_kes >= 0),
  eta_minutes integer not null default 35,
  active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 6. Menu Catalog
create table if not exists public.menu_items (
  id text primary key,
  name text not null,
  category menu_category not null,
  price_kes integer not null check (price_kes >= 0),
  badge text,
  calories text,
  prep_tag text,
  image_url text,
  hover_image_url text,
  accent_hex text,
  layers jsonb not null default '[]'::jsonb,
  description text,
  in_stock boolean not null default true,
  daily_stock_limit integer,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_menu_items_updated on public.menu_items;
create trigger trg_menu_items_updated
  before update on public.menu_items
  for each row execute function public.set_updated_at();

-- 7. 3D Cup Customizer Options
create table if not exists public.customizer_options (
  id text primary key,
  group_key customizer_group not null,
  name text not null,
  price_kes integer not null check (price_kes >= 0),
  meta jsonb not null default '{}'::jsonb,
  in_stock boolean not null default true,
  sort_order integer not null default 0,
  active boolean not null default true
);

-- 8. Customers CRM
create table if not exists public.customers (
  id uuid primary key default gen_random_uuid(),
  full_name text not null,
  phone text not null unique,
  default_zone_id text references public.delivery_zones(id) on delete set null,
  delivery_notes text,
  total_orders integer not null default 0,
  total_spent_kes integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists trg_customers_updated on public.customers;
create trigger trg_customers_updated
  before update on public.customers
  for each row execute function public.set_updated_at();

-- 9. Orders & Order Items
create sequence if not exists public.order_ref_seq start 1;

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_ref text unique not null default (
    'SS-' || to_char(now(), 'YYYY') || '-' || lpad(nextval('public.order_ref_seq')::text, 4, '0')
  ),
  customer_id uuid references public.customers(id) on delete set null,
  customer_name text not null,
  customer_phone text not null,
  zone_id text references public.delivery_zones(id) on delete set null,
  zone_label text not null,
  delivery_address text,
  subtotal_kes integer not null check (subtotal_kes >= 0),
  delivery_fee_kes integer not null default 0 check (delivery_fee_kes >= 0),
  discount_kes integer not null default 0 check (discount_kes >= 0),
  total_kes integer not null check (total_kes >= 0),
  status order_status not null default 'new',
  payment_method payment_method not null default 'mpesa',
  payment_status payment_status not null default 'pending',
  mpesa_code text unique,
  source text not null default 'web' check (source in ('web', 'whatsapp', 'instagram', 'walkin', 'admin')),
  gift_note text,
  kitchen_notes text,
  rider_name text,
  scheduled_for timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_orders_status on public.orders(status);
create index if not exists idx_orders_created_at on public.orders(created_at desc);
create index if not exists idx_orders_customer_phone on public.orders(customer_phone);

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated
  before update on public.orders
  for each row execute function public.set_updated_at();

create table if not exists public.order_items (
  id serial primary key,
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id text references public.menu_items(id) on delete set null,
  item_name text not null,
  item_type text not null default 'cup' check (item_type in ('cup', 'custom_cup', 'four_pack')),
  quantity integer not null check (quantity > 0),
  unit_price_kes integer not null check (unit_price_kes >= 0),
  line_total_kes integer not null check (line_total_kes >= 0),
  layers jsonb not null default '[]'::jsonb,
  gift_note text
);

create index if not exists idx_order_items_order_id on public.order_items(order_id);

-- 10. Payments Ledger
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  method payment_method not null default 'mpesa',
  amount_kes integer not null check (amount_kes >= 0),
  mpesa_code text unique,
  mpesa_phone text,
  status payment_status not null default 'pending',
  verified_by uuid references auth.users(id) on delete set null,
  verified_at timestamptz,
  notes text,
  created_at timestamptz not null default now()
);

create index if not exists idx_payments_order_id on public.payments(order_id);
create index if not exists idx_payments_status on public.payments(status);

-- 11. Daily Expenses (Ingredients, Packaging, Rider Payouts, Marketing)
create table if not exists public.expenses (
  id uuid primary key default gen_random_uuid(),
  category text not null check (category in ('ingredients', 'packaging', 'delivery_rider', 'marketing', 'utilities', 'equipment', 'other')),
  description text not null,
  amount_kes integer not null check (amount_kes >= 0),
  incurred_on date not null default current_date,
  supplier text,
  receipt_note text,
  created_at timestamptz not null default now()
);

create index if not exists idx_expenses_incurred_on on public.expenses(incurred_on desc);

-- 12. Phone Normalization Helper (Kenya 254XXXXXXXXX)
create or replace function public.normalize_ke_phone(p_raw text)
returns text
language plpgsql
immutable
as $$
declare
  v_digits text;
begin
  v_digits := regexp_replace(coalesce(p_raw, ''), '[^0-9]', '', 'g');
  if length(v_digits) = 10 and (v_digits like '07%' or v_digits like '01%') then
    return '254' || substring(v_digits from 2);
  elsif length(v_digits) = 9 and (v_digits like '7%' or v_digits like '1%') then
    return '254' || v_digits;
  elsif length(v_digits) = 12 and v_digits like '254%' then
    return v_digits;
  end if;
  return v_digits;
end;
$$;

-- 13. Public Order Creation RPC (Validated, Rate-Limited, Atomic)
create or replace function public.create_sweetspot_order(payload jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_phone text;
  v_zone_id text;
  v_zone_row public.delivery_zones%rowtype;
  v_customer_id uuid;
  v_order_id uuid;
  v_order_ref text;
  v_item jsonb;
  v_qty integer;
  v_unit_price integer;
  v_line_total integer;
  v_subtotal integer := 0;
  v_delivery_fee integer := 0;
  v_total integer := 0;
  v_item_type text;
  v_menu_id text;
  v_mpesa_code text;
  v_source text;
  v_orders_open boolean := true;
begin
  -- Check store open setting
  select coalesce((value)::text::boolean, true)
    into v_orders_open
    from public.settings
   where key = 'orders_open';

  if not coalesce(v_orders_open, true) then
    raise exception 'Ordering is currently paused. Please check back shortly or message us on WhatsApp.';
  end if;

  v_name := trim(coalesce(payload->>'customer_name', ''));
  v_phone := public.normalize_ke_phone(payload->>'customer_phone');
  v_zone_id := trim(coalesce(payload->>'zone_id', 'cbd'));
  v_mpesa_code := nullif(upper(trim(coalesce(payload->>'mpesa_code', ''))), '');
  v_source := coalesce(nullif(trim(payload->>'source'), ''), 'web');

  if v_name = '' then
    raise exception 'Customer name is required';
  end if;

  if length(v_phone) < 10 then
    raise exception 'Please enter a valid Kenyan M-Pesa phone number';
  end if;

  if not public.check_rate_limit('create_order:' || v_phone, 12, 600) then
    raise exception 'Too many order attempts. Please wait a few minutes.';
  end if;

  if jsonb_typeof(payload->'items') <> 'array' or jsonb_array_length(payload->'items') = 0 then
    raise exception 'Your bag is empty';
  end if;

  select * into v_zone_row
    from public.delivery_zones
   where id = v_zone_id and active = true;

  if not found then
    v_delivery_fee := coalesce((payload->>'delivery_fee_kes')::integer, 0);
  else
    v_delivery_fee := v_zone_row.fee_kes;
  end if;

  -- Calculate subtotal from submitted items
  for v_item in select * from jsonb_array_elements(payload->'items')
  loop
    v_qty := greatest(1, coalesce((v_item->>'qty')::integer, (v_item->>'quantity')::integer, 1));
    v_unit_price := greatest(0, coalesce((v_item->>'price')::integer, (v_item->>'unit_price_kes')::integer, 0));
    v_subtotal := v_subtotal + (v_qty * v_unit_price);
  end loop;

  v_total := v_subtotal + v_delivery_fee;

  -- Upsert customer profile
  insert into public.customers (full_name, phone, default_zone_id, total_orders, total_spent_kes)
  values (v_name, v_phone, v_zone_row.id, 1, v_total)
  on conflict (phone) do update
    set full_name = excluded.full_name,
        default_zone_id = coalesce(excluded.default_zone_id, customers.default_zone_id),
        total_orders = customers.total_orders + 1,
        total_spent_kes = customers.total_spent_kes + excluded.total_spent_kes,
        updated_at = now()
  returning id into v_customer_id;

  -- Insert order
  insert into public.orders (
    customer_id,
    customer_name,
    customer_phone,
    zone_id,
    zone_label,
    delivery_address,
    subtotal_kes,
    delivery_fee_kes,
    total_kes,
    status,
    payment_method,
    payment_status,
    mpesa_code,
    source,
    gift_note,
    kitchen_notes
  )
  values (
    v_customer_id,
    v_name,
    v_phone,
    v_zone_row.id,
    coalesce(v_zone_row.label, nullif(trim(payload->>'zone_label'), ''), 'Nakuru Delivery'),
    nullif(trim(coalesce(payload->>'delivery_address', '')), ''),
    v_subtotal,
    v_delivery_fee,
    v_total,
    case when v_mpesa_code is not null then 'mpesa_pending'::order_status else 'new'::order_status end,
    'mpesa',
    'pending',
    v_mpesa_code,
    case when v_source in ('web','whatsapp','instagram','walkin','admin') then v_source else 'web' end,
    nullif(trim(coalesce(payload->>'gift_note', '')), ''),
    nullif(trim(coalesce(payload->>'kitchen_notes', '')), '')
  )
  returning id, order_ref into v_order_id, v_order_ref;

  -- Insert order line items
  for v_item in select * from jsonb_array_elements(payload->'items')
  loop
    v_qty := greatest(1, coalesce((v_item->>'qty')::integer, (v_item->>'quantity')::integer, 1));
    v_unit_price := greatest(0, coalesce((v_item->>'price')::integer, (v_item->>'unit_price_kes')::integer, 0));
    v_line_total := v_qty * v_unit_price;

    if coalesce((v_item->>'isBox')::boolean, false) or (v_item->>'item_type') = 'four_pack' then
      v_item_type := 'four_pack';
    elsif coalesce((v_item->>'isCustom')::boolean, false) or (v_item->>'item_type') = 'custom_cup' then
      v_item_type := 'custom_cup';
    else
      v_item_type := 'cup';
    end if;

    v_menu_id := null;
    if v_item_type = 'cup' and nullif(trim(coalesce(v_item->>'id', '')), '') is not null then
      select id into v_menu_id from public.menu_items where id = trim(v_item->>'id');
    end if;

    insert into public.order_items (
      order_id,
      menu_item_id,
      item_name,
      item_type,
      quantity,
      unit_price_kes,
      line_total_kes,
      layers,
      gift_note
    )
    values (
      v_order_id,
      v_menu_id,
      coalesce(nullif(trim(v_item->>'name'), ''), 'Handcrafted Sweet Spot Cup'),
      v_item_type,
      v_qty,
      v_unit_price,
      v_line_total,
      case when jsonb_typeof(v_item->'layers') = 'array' then v_item->'layers' else '[]'::jsonb end,
      nullif(trim(coalesce(v_item->>'giftNote', v_item->>'gift_note', '')), '')
    );
  end loop;

  -- Record initial pending payment entry
  insert into public.payments (
    order_id, method, amount_kes, mpesa_code, mpesa_phone, status
  )
  values (
    v_order_id, 'mpesa', v_total, v_mpesa_code, v_phone, 'pending'
  );

  return jsonb_build_object(
    'order_id', v_order_id,
    'order_ref', v_order_ref,
    'subtotal_kes', v_subtotal,
    'delivery_fee_kes', v_delivery_fee,
    'total_kes', v_total,
    'status', case when v_mpesa_code is not null then 'mpesa_pending' else 'new' end
  );
end;
$$;

-- 14. Public Order Status Lookup RPC
create or replace function public.lookup_sweetspot_order(p_order_ref text, p_phone text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_phone text;
  v_ref text;
  v_order public.orders%rowtype;
  v_items jsonb;
begin
  v_phone := public.normalize_ke_phone(p_phone);
  v_ref := upper(trim(coalesce(p_order_ref, '')));

  if not public.check_rate_limit('lookup_order:' || v_phone, 20, 600) then
    raise exception 'Too many lookup requests. Please try again shortly.';
  end if;

  select * into v_order
    from public.orders
   where order_ref = v_ref
     and customer_phone = v_phone;

  if not found then
    return null;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'item_name', item_name,
    'item_type', item_type,
    'quantity', quantity,
    'line_total_kes', line_total_kes,
    'layers', layers,
    'gift_note', gift_note
  )), '[]'::jsonb)
    into v_items
    from public.order_items
   where order_id = v_order.id;

  return jsonb_build_object(
    'order_ref', v_order.order_ref,
    'customer_name', v_order.customer_name,
    'zone_label', v_order.zone_label,
    'total_kes', v_order.total_kes,
    'status', v_order.status,
    'payment_status', v_order.payment_status,
    'created_at', v_order.created_at,
    'items', v_items
  );
end;
$$;

-- 15. Analytics & Operations Views (for the All-in-One Dashboard)
create or replace view public.daily_sales_summary as
select
  date_trunc('day', created_at at time zone 'Africa/Nairobi')::date as sale_date,
  count(*) filter (where status <> 'cancelled') as orders_count,
  coalesce(sum(total_kes) filter (where status <> 'cancelled'), 0) as gross_revenue_kes,
  coalesce(sum(total_kes) filter (where payment_status = 'verified'), 0) as verified_revenue_kes,
  coalesce(sum(delivery_fee_kes) filter (where status <> 'cancelled'), 0) as delivery_fees_kes,
  coalesce(round(avg(total_kes) filter (where status <> 'cancelled')), 0) as avg_order_kes
from public.orders
group by 1
order by 1 desc;

create or replace view public.daily_prep_queue as
select
  oi.item_name,
  oi.item_type,
  sum(oi.quantity) as total_qty,
  count(distinct o.id) as order_count
from public.order_items oi
join public.orders o on o.id = oi.order_id
where o.status in ('new', 'mpesa_pending', 'confirmed', 'preparing')
group by oi.item_name, oi.item_type
order by total_qty desc, oi.item_name asc;

create or replace view public.zone_dispatch_queue as
select
  o.zone_id,
  o.zone_label,
  count(*) as pending_orders,
  sum(o.total_kes) as batch_value_kes,
  min(o.created_at) as oldest_order_at
from public.orders o
where o.status in ('confirmed', 'preparing', 'sealed', 'out_for_delivery')
group by o.zone_id, o.zone_label
order by oldest_order_at asc;

-- 16. Row-Level Security (RLS)
alter table public.settings enable row level security;
alter table public.admins enable row level security;
alter table public.rate_limits enable row level security;
alter table public.delivery_zones enable row level security;
alter table public.menu_items enable row level security;
alter table public.customizer_options enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.payments enable row level security;
alter table public.expenses enable row level security;

-- Public read policies (catalog & delivery zones only)
drop policy if exists "Public can read public settings" on public.settings;
create policy "Public can read public settings"
  on public.settings for select
  using (is_public = true or public.is_admin());

drop policy if exists "Public can read active delivery zones" on public.delivery_zones;
create policy "Public can read active delivery zones"
  on public.delivery_zones for select
  using (active = true or public.is_admin());

drop policy if exists "Public can read active menu items" on public.menu_items;
create policy "Public can read active menu items"
  on public.menu_items for select
  using (active = true or public.is_admin());

drop policy if exists "Public can read active customizer options" on public.customizer_options;
create policy "Public can read active customizer options"
  on public.customizer_options for select
  using (active = true or public.is_admin());

-- Admin full access policies
drop policy if exists "Admins manage settings" on public.settings;
create policy "Admins manage settings"
  on public.settings for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins read own membership" on public.admins;
create policy "Admins read own membership"
  on public.admins for select using (user_id = auth.uid() or public.is_admin());

drop policy if exists "Admins manage delivery zones" on public.delivery_zones;
create policy "Admins manage delivery zones"
  on public.delivery_zones for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage menu items" on public.menu_items;
create policy "Admins manage menu items"
  on public.menu_items for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage customizer options" on public.customizer_options;
create policy "Admins manage customizer options"
  on public.customizer_options for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage customers" on public.customers;
create policy "Admins manage customers"
  on public.customers for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage orders" on public.orders;
create policy "Admins manage orders"
  on public.orders for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage order items" on public.order_items;
create policy "Admins manage order items"
  on public.order_items for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage payments" on public.payments;
create policy "Admins manage payments"
  on public.payments for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "Admins manage expenses" on public.expenses;
create policy "Admins manage expenses"
  on public.expenses for all using (public.is_admin()) with check (public.is_admin());

-- Table privileges (RLS policies still enforce row-level security)
grant usage on schema public to anon, authenticated;
grant select on public.settings, public.delivery_zones, public.menu_items, public.customizer_options to anon, authenticated;
grant select, insert, update, delete on
  public.settings,
  public.admins,
  public.delivery_zones,
  public.menu_items,
  public.customizer_options,
  public.customers,
  public.orders,
  public.order_items,
  public.payments,
  public.expenses
to authenticated;
grant select on public.daily_sales_summary, public.daily_prep_queue, public.zone_dispatch_queue to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- Grant execute on public RPCs
grant execute on function public.create_sweetspot_order(jsonb) to anon, authenticated;
grant execute on function public.lookup_sweetspot_order(text, text) to anon, authenticated;
