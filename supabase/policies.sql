-- Enable RLS
alter table public.profiles enable row level security;
alter table public.bookings enable row level security;
alter table public.notification_logs enable row level security;

-- Helper: get auth.uid()
-- Profiles policies:
create policy "Profile owner can select own profile"
on public.profiles
for select
using (auth.uid() = id);

create policy "Insert own profile at signup"
on public.profiles
for insert
with check (auth.uid() = id);

create policy "Update own profile"
on public.profiles
for update
using (auth.uid() = id);

-- Bookings policies:
-- Traveler: can insert bookings where traveler_id = auth.uid()
create policy "Traveler can insert own bookings"
on public.bookings
for insert
with check (traveler_id = auth.uid());

-- Traveler: can select their own bookings
create policy "Traveler can select own bookings"
on public.bookings
for select
using (traveler_id = auth.uid());

-- Companion: can select bookings assigned to them
create policy "Companion can select assigned bookings"
on public.bookings
for select
using (companion_id = auth.uid());

-- (optional) allow companions to update only if assigned (not required for MVP)
create policy "Companion can update assigned bookings"
on public.bookings
for update
using (companion_id = auth.uid());

-- Notifications:
-- Allow traveler or assigned companion to select logs for relevant booking
create policy "View logs if related to booking"
on public.notification_logs
for select
using (
  exists(
    select 1 from public.bookings b
    where b.id = notification_logs.booking_id
      and (b.traveler_id = auth.uid() or b.companion_id = auth.uid())
  )
);

-- Only server (service role) inserts logs (no policy needed for client)
