-- 1) role enum
create type public.user_role as enum ('TRAVELER', 'COMPANION');

-- 2) profiles
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role public.user_role not null,
  stripe_account_id text,                  -- for COMPANION after onboarding
  created_at timestamptz not null default now()
);

-- Keep email unique for convenience
create unique index on public.profiles (email);

-- 3) bookings
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  traveler_id uuid not null references public.profiles(id) on delete cascade,
  companion_id uuid references public.profiles(id) on delete set null,
  flight_number text not null,
  flight_date date not null,
  help_type text not null check (help_type in ('Boarding Help','Baggage Claim','Wheelchair Assist')),
  stripe_payment_intent_id text,   -- created on booking
  amount_cents integer not null default 5000, -- $50 example test amount
  application_fee_cents integer not null default 500, -- $5 app fee example
  created_at timestamptz not null default now()
);

-- 4) simple notification log (optional, or just console.log)
create table public.notification_logs (
  id bigserial primary key,
  booking_id uuid references public.bookings(id) on delete cascade,
  payload jsonb not null,
  created_at timestamptz not null default now()
);
