-- Run on the store project as the migration owner. Express is the only writer.
begin;
create table if not exists public.ghritva_orders (
 id uuid primary key,
 user_id uuid not null references auth.users(id) on delete restrict,
 email text not null,
 request_id uuid not null,
 address jsonb not null check(jsonb_typeof(address)='object'),
 items jsonb not null check(jsonb_typeof(items)='array' and jsonb_array_length(items)>0),
 subtotal integer not null check(subtotal>0),
 shipping integer not null check(shipping>=0),
 total integer not null check(total=subtotal+shipping),
 method text not null check(method in ('cod','razorpay')),
 payment text not null check(payment in ('pending','paid','due','collected','void','refunded')),
 status text not null check(status in ('awaiting_payment','placed','confirmed','shipped','delivered','cancelled')),
 razorpay_order_id text unique,
 payment_id text unique,
 paid_at timestamptz,
 tracking text not null default '',
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 revision integer not null default 0,
 unique(user_id,request_id),
 check((method='cod' and payment in ('due','collected','void') and razorpay_order_id is null and payment_id is null)
 or (method='razorpay' and payment in ('pending','paid','refunded') and (payment='pending' or (payment_id is not null and razorpay_order_id is not null)))),
 check((status <> 'awaiting_payment') or (method='razorpay' and payment='pending')),
 check(status not in ('confirmed','shipped','placed','delivered') or method='cod' or payment='paid'),
 check(status<>'delivered' or payment in ('paid','collected'))
);
create index if not exists ghritva_orders_history on public.ghritva_orders(user_id, created_at desc);
create index if not exists ghritva_orders_recent on public.ghritva_orders(created_at desc,id);
alter table public.ghritva_orders enable row level security;
revoke all on public.ghritva_orders from public, anon, authenticated;
grant select,insert,update on public.ghritva_orders to service_role;
-- No browser policies. All reads and writes go through Express, even for admins.
commit;
