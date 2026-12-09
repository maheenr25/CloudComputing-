alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;
alter table public.messages enable row level security;
alter table public.payments enable row level security;

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

do $$
declare
  existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'services', 'bookings', 'messages', 'payments')
  loop
    execute format(
      'drop policy %I on %I.%I',
      existing_policy.policyname,
      existing_policy.schemaname,
      existing_policy.tablename
    );
  end loop;
end;
$$;

create policy "authenticated read profiles" on public.profiles
for select to authenticated using (true);

create policy "users update own basic profile" on public.profiles
for update to authenticated
using (auth.uid() = id)
with check (
  auth.uid() = id
  and role = public.current_profile_role()
);

create policy "admins update other profiles" on public.profiles
for update to authenticated
using (public.current_profile_role() = 'admin' and auth.uid() <> id)
with check (public.current_profile_role() = 'admin' and auth.uid() <> id);

create policy "active services readable" on public.services
for select to authenticated
using (
  is_active = true
  or provider_id = auth.uid()
  or public.current_profile_role() = 'admin'
);

create policy "providers manage own services" on public.services
for all to authenticated
using (provider_id = auth.uid() and public.current_profile_role() = 'provider')
with check (provider_id = auth.uid() and public.current_profile_role() = 'provider');

create policy "admins manage services" on public.services
for all to authenticated
using (public.current_profile_role() = 'admin')
with check (public.current_profile_role() = 'admin');

create policy "booking participants read" on public.bookings
for select to authenticated
using (
  consumer_id = auth.uid()
  or provider_id = auth.uid()
  or public.current_profile_role() = 'admin'
);

create policy "consumers create bookings" on public.bookings
for insert to authenticated
with check (
  consumer_id = auth.uid()
  and public.current_profile_role() = 'consumer'
);

create policy "participants update bookings" on public.bookings
for update to authenticated
using (consumer_id = auth.uid() or provider_id = auth.uid())
with check (consumer_id = auth.uid() or provider_id = auth.uid());

create policy "admins update bookings" on public.bookings
for update to authenticated
using (public.current_profile_role() = 'admin')
with check (public.current_profile_role() = 'admin');

create policy "message participants read" on public.messages
for select to authenticated
using (sender_id = auth.uid() or receiver_id = auth.uid());

create policy "users send messages" on public.messages
for insert to authenticated
with check (sender_id = auth.uid());

create policy "payment participants read" on public.payments
for select to authenticated
using (
  payer_id = auth.uid()
  or payee_id = auth.uid()
  or public.current_profile_role() = 'admin'
);

create policy "consumers create simulated payments" on public.payments
for insert to authenticated
with check (
  payer_id = auth.uid()
  and simulated = true
  and exists (
    select 1
    from public.bookings booking
    where booking.id = booking_id
      and booking.consumer_id = auth.uid()
      and booking.provider_id = payee_id
      and booking.price = amount
  )
);
