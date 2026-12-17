-- SnapCut AI database setup. Run this whole file once in the Supabase SQL Editor.
-- It contains the same SQL as drizzle/migrations/0000_snapcut_core_schema.sql
-- and drizzle/migrations/0001_snapcut_results_bucket.sql.

-- ============ ENUMS ============
create type public.job_status as enum ('QUEUED','PROCESSING','COMPLETED','FAILED','EXPIRED');
create type public.credit_txn_type as enum ('FREE_ALLOCATION','PURCHASE','SUBSCRIPTION','PROCESSING_USAGE','REFUND');
create type public.subscription_status as enum ('CREATED','ACTIVE','PAST_DUE','CANCELLED','EXPIRED');
create type public.payment_status as enum ('CREATED','PENDING','PAID','FAILED','REFUNDED');

-- ============ PLANS ============
create table public.plans (
  id text primary key,
  name text not null,
  description text not null default '',
  price_amount integer not null default 0,        -- minor units (paise)
  currency text not null default 'INR',
  billing_interval text not null default 'month', -- month | none
  monthly_credits integer not null default 0,
  credit_cost_per_image integer not null default 1,
  features jsonb not null default '[]'::jsonb,
  sort_order integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
grant select on public.plans to anon, authenticated;
grant all on public.plans to service_role;
alter table public.plans enable row level security;
create policy "Plans are publicly readable" on public.plans for select using (true);

insert into public.plans (id,name,description,price_amount,billing_interval,monthly_credits,features,sort_order) values
('free','Free','Try SnapCut AI with a few images every day.',0,'none',15,
  '["15 background removals per month","Transparent PNG downloads","Standard processing queue","Results kept for 24 hours"]'::jsonb,1),
('pro','Pro','For creators and sellers who work with images every week.',49900,'month',300,
  '["300 background removals per month","Priority processing queue","Transparent PNG downloads","Processing history","Email support"]'::jsonb,2),
('business','Business','High volume usage with API access for teams.',199900,'month',2000,
  '["2000 background removals per month","Highest priority processing","API access (coming soon)","Processing history","Priority support"]'::jsonb,3);

-- ============ PROFILES ============
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  full_name text,
  plan_id text not null default 'free' references public.plans(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.profiles to authenticated;
grant all on public.profiles to service_role;
alter table public.profiles enable row level security;
create policy "Users read own profile" on public.profiles for select to authenticated using (auth.uid() = id);
create policy "Users update own profile" on public.profiles for update to authenticated using (auth.uid() = id);

-- ============ CREDIT BALANCES ============
create table public.credit_balances (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance integer not null default 0,
  lifetime_used integer not null default 0,
  period_used integer not null default 0,
  period_reset_at timestamptz not null default (now() + interval '30 days'),
  updated_at timestamptz not null default now()
);
grant select on public.credit_balances to authenticated;
grant all on public.credit_balances to service_role;
alter table public.credit_balances enable row level security;
create policy "Users read own balance" on public.credit_balances for select to authenticated using (auth.uid() = user_id);

-- ============ CREDIT TRANSACTIONS ============
create table public.credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  type public.credit_txn_type not null,
  amount integer not null,
  balance_after integer not null,
  reference text,
  note text,
  created_at timestamptz not null default now()
);
create index credit_transactions_user_idx on public.credit_transactions (user_id, created_at desc);
grant select on public.credit_transactions to authenticated;
grant all on public.credit_transactions to service_role;
alter table public.credit_transactions enable row level security;
create policy "Users read own transactions" on public.credit_transactions for select to authenticated using (auth.uid() = user_id);

-- ============ PROCESSING JOBS ============
create table public.processing_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  original_filename text not null,
  original_format text not null,
  file_size integer not null,
  width integer,
  height integer,
  status public.job_status not null default 'QUEUED',
  input_asset_id text,
  output_asset_id text,
  credits_charged integer not null default 0,
  error_code text,
  processing_started_at timestamptz,
  processing_completed_at timestamptz,
  expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index processing_jobs_user_idx on public.processing_jobs (user_id, created_at desc);
grant select on public.processing_jobs to authenticated;
grant all on public.processing_jobs to service_role;
alter table public.processing_jobs enable row level security;
create policy "Users read own jobs" on public.processing_jobs for select to authenticated using (auth.uid() = user_id);

-- ============ SUBSCRIPTIONS ============
create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text not null references public.plans(id),
  status public.subscription_status not null default 'CREATED',
  razorpay_customer_id text,
  razorpay_subscription_id text unique,
  current_period_start timestamptz,
  current_period_end timestamptz,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index subscriptions_user_idx on public.subscriptions (user_id, created_at desc);
grant select on public.subscriptions to authenticated;
grant all on public.subscriptions to service_role;
alter table public.subscriptions enable row level security;
create policy "Users read own subscriptions" on public.subscriptions for select to authenticated using (auth.uid() = user_id);

-- ============ PAYMENTS ============
create table public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan_id text references public.plans(id),
  kind text not null default 'subscription', -- subscription | credit_pack
  amount integer not null,
  currency text not null default 'INR',
  credits_granted integer not null default 0,
  status public.payment_status not null default 'CREATED',
  razorpay_order_id text unique,
  razorpay_payment_id text unique,
  razorpay_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_user_idx on public.payments (user_id, created_at desc);
grant select on public.payments to authenticated;
grant all on public.payments to service_role;
alter table public.payments enable row level security;
create policy "Users read own payments" on public.payments for select to authenticated using (auth.uid() = user_id);

-- ============ WEBHOOK EVENT LEDGER (idempotency) ============
create table public.razorpay_events (
  id text primary key,
  event_type text not null,
  payload jsonb not null,
  processed_at timestamptz not null default now()
);
grant all on public.razorpay_events to service_role;
alter table public.razorpay_events enable row level security;

-- ============ CONTACT MESSAGES ============
create table public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  subject text not null,
  message text not null,
  created_at timestamptz not null default now()
);
grant all on public.contact_messages to service_role;
alter table public.contact_messages enable row level security;

-- ============ FUNCTIONS / TRIGGERS ============
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end $$;

create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger jobs_touch before update on public.processing_jobs for each row execute function public.touch_updated_at();
create trigger subs_touch before update on public.subscriptions for each row execute function public.touch_updated_at();
create trigger payments_touch before update on public.payments for each row execute function public.touch_updated_at();

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare free_credits integer;
begin
  select monthly_credits into free_credits from public.plans where id = 'free';
  insert into public.profiles (id, email, full_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name'))
  on conflict (id) do nothing;
  insert into public.credit_balances (user_id, balance, period_reset_at)
  values (new.id, coalesce(free_credits,0), now() + interval '30 days')
  on conflict (user_id) do nothing;
  insert into public.credit_transactions (user_id, type, amount, balance_after, note)
  values (new.id, 'FREE_ALLOCATION', coalesce(free_credits,0), coalesce(free_credits,0), 'Free plan monthly allocation');
  return new;
end $$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Atomic period reset + credit consumption. Never callable by clients.
create or replace function public.consume_credits(_user_id uuid, _amount integer, _reference text)
returns integer language plpgsql security definer set search_path = public as $$
declare new_balance integer; monthly integer;
begin
  select p.monthly_credits into monthly
  from public.profiles pr join public.plans p on p.id = pr.plan_id
  where pr.id = _user_id;

  update public.credit_balances
     set balance = coalesce(monthly, 0), period_used = 0,
         period_reset_at = now() + interval '30 days', updated_at = now()
   where user_id = _user_id and period_reset_at <= now();

  update public.credit_balances
     set balance = balance - _amount,
         period_used = period_used + _amount,
         lifetime_used = lifetime_used + _amount,
         updated_at = now()
   where user_id = _user_id and balance >= _amount
  returning balance into new_balance;

  if new_balance is null then
    return null;
  end if;

  insert into public.credit_transactions (user_id, type, amount, balance_after, reference, note)
  values (_user_id, 'PROCESSING_USAGE', -_amount, new_balance, _reference, 'Background removal');

  return new_balance;
end $$;

revoke all on function public.consume_credits(uuid, integer, text) from public, anon, authenticated;
grant execute on function public.consume_credits(uuid, integer, text) to service_role;

create or replace function public.grant_credits(_user_id uuid, _amount integer, _type public.credit_txn_type, _reference text, _note text)
returns integer language plpgsql security definer set search_path = public as $$
declare new_balance integer;
begin
  update public.credit_balances set balance = balance + _amount, updated_at = now()
   where user_id = _user_id returning balance into new_balance;
  if new_balance is null then
    insert into public.credit_balances (user_id, balance) values (_user_id, _amount)
    returning balance into new_balance;
  end if;
  insert into public.credit_transactions (user_id, type, amount, balance_after, reference, note)
  values (_user_id, _type, _amount, new_balance, _reference, _note);
  return new_balance;
end $$;

revoke all on function public.grant_credits(uuid, integer, public.credit_txn_type, text, text) from public, anon, authenticated;
grant execute on function public.grant_credits(uuid, integer, public.credit_txn_type, text, text) to service_role;

-- Private storage bucket for temporary processed results.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('snapcut-results', 'snapcut-results', false, 20971520, array['image/png'])
on conflict (id) do nothing;

-- Users may only read their own folder (<user_id>/<job_id>.png).
drop policy if exists "Users read own results" on storage.objects;
create policy "Users read own results"
on storage.objects for select to authenticated
using (bucket_id = 'snapcut-results' and (storage.foldername(name))[1] = auth.uid()::text);
