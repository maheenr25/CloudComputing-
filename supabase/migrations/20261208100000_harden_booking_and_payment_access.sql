create table if not exists public.service_categories (
  name text primary key,
  created_at timestamptz not null default now(),
  constraint service_categories_name_not_empty check (length(btrim(name)) > 0)
);

insert into public.service_categories (name)
values ('Food'), ('Beauty'), ('Home Services'), ('Tutoring'), ('Cleaning'), ('Pet Care'), ('Other')
on conflict (name) do nothing;

insert into public.service_categories (name)
select distinct btrim(category)
from public.services
where nullif(btrim(category), '') is not null
on conflict (name) do nothing;

alter table public.payments
  drop constraint if exists payments_booking_id_key;

create unique index if not exists idx_payments_one_paid_per_booking
  on public.payments(booking_id) where status = 'paid';
create index if not exists idx_messages_booking_id on public.messages(booking_id);
create index if not exists idx_payments_payer_id on public.payments(payer_id);
create index if not exists idx_payments_payee_id on public.payments(payee_id);

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.services'::regclass
      and conname = 'services_category_fkey'
  ) then
    alter table public.services
      add constraint services_category_fkey
      foreign key (category) references public.service_categories(name)
      on update cascade on delete restrict not valid;
  end if;
end;
$$;

create or replace function public.current_profile_role()
returns text
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace view public.profile_directory
with (security_barrier = true, security_invoker = false)
as
select id, name, role,
  case
    when role = 'provider' or id = auth.uid() or public.current_profile_role() = 'admin'
      then postcode
    else null
  end as postcode
from public.profiles;

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.service_categories enable row level security;
alter table public.bookings enable row level security;
alter table public.messages enable row level security;
alter table public.payments enable row level security;

do $$
declare existing_policy record;
begin
  for existing_policy in
    select schemaname, tablename, policyname
    from pg_policies
    where schemaname = 'public'
      and tablename in ('profiles', 'services', 'service_categories', 'bookings', 'messages', 'payments')
  loop
    execute format('drop policy %I on %I.%I',
      existing_policy.policyname, existing_policy.schemaname, existing_policy.tablename);
  end loop;
end;
$$;

create policy "users read own profiles" on public.profiles
for select to authenticated
using (auth.uid() = id or public.current_profile_role() = 'admin');

create policy "users update own basic profile" on public.profiles
for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id and role = public.current_profile_role());

create policy "admins update other profiles" on public.profiles
for update to authenticated
using (public.current_profile_role() = 'admin' and auth.uid() <> id)
with check (public.current_profile_role() = 'admin' and auth.uid() <> id);

create policy "active services readable" on public.services
for select to authenticated
using (is_active = true or provider_id = auth.uid() or public.current_profile_role() = 'admin');

create policy "providers manage own services" on public.services
for all to authenticated
using (provider_id = auth.uid() and public.current_profile_role() = 'provider')
with check (provider_id = auth.uid() and public.current_profile_role() = 'provider');

create policy "admins manage services" on public.services
for all to authenticated
using (public.current_profile_role() = 'admin')
with check (public.current_profile_role() = 'admin');

create policy "authenticated read service categories" on public.service_categories
for select to authenticated using (true);

create policy "providers create service categories" on public.service_categories
for insert to authenticated
with check (public.current_profile_role() = 'provider');

create policy "admins manage service categories" on public.service_categories
for all to authenticated
using (public.current_profile_role() = 'admin')
with check (public.current_profile_role() = 'admin');

create policy "booking participants read" on public.bookings
for select to authenticated
using (consumer_id = auth.uid() or provider_id = auth.uid() or public.current_profile_role() = 'admin');

create policy "consumers create bookings" on public.bookings
for insert to authenticated
with check (
  consumer_id = auth.uid()
  and public.current_profile_role() = 'consumer'
  and status = 'pending'
  and booking_end_time > booking_time
  and exists (
    select 1 from public.services service
    where service.id = bookings.service_id
      and service.provider_id = bookings.provider_id
      and service.price = bookings.price
      and service.is_active
  )
);

create policy "participants update bookings" on public.bookings
for update to authenticated
using (
  (consumer_id = auth.uid() and public.current_profile_role() = 'consumer')
  or (provider_id = auth.uid() and public.current_profile_role() = 'provider')
  or public.current_profile_role() = 'admin'
)
with check (
  (consumer_id = auth.uid() and public.current_profile_role() = 'consumer')
  or (provider_id = auth.uid() and public.current_profile_role() = 'provider')
  or public.current_profile_role() = 'admin'
);

create policy "message participants read" on public.messages
for select to authenticated using (sender_id = auth.uid() or receiver_id = auth.uid());

create policy "users send messages" on public.messages
for insert to authenticated
with check (
  sender_id = auth.uid()
  and booking_id is not null
  and exists (
    select 1 from public.bookings booking
    where booking.id = messages.booking_id
      and (
        (booking.consumer_id = auth.uid() and booking.provider_id = messages.receiver_id)
        or (booking.provider_id = auth.uid() and booking.consumer_id = messages.receiver_id)
      )
  )
);

create policy "receivers mark messages read" on public.messages
for update to authenticated
using (receiver_id = auth.uid())
with check (receiver_id = auth.uid());

create policy "senders delete messages" on public.messages
for delete to authenticated using (sender_id = auth.uid());

create policy "payment participants read" on public.payments
for select to authenticated
using (payer_id = auth.uid() or payee_id = auth.uid() or public.current_profile_role() = 'admin');

create or replace function public.enforce_booking_rules()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  service_row public.services%rowtype;
  actor_role text := public.current_profile_role();
begin
  if tg_op = 'INSERT' then
    if auth.uid() is null or actor_role <> 'consumer'
      or new.consumer_id <> auth.uid()
      or new.status <> 'pending'
      or new.booking_end_time <= new.booking_time
    then
      raise exception using errcode = '42501', message = 'Invalid booking creation';
    end if;
    select * into service_row from public.services
    where id = new.service_id and is_active;
    if not found or new.provider_id <> service_row.provider_id
      or new.price <> service_row.price
    then
      raise exception using errcode = '23514', message = 'Booking must match an active service';
    end if;
    return new;
  end if;

  if new.service_id is distinct from old.service_id
    or new.provider_id is distinct from old.provider_id
    or new.consumer_id is distinct from old.consumer_id
    or new.booking_date is distinct from old.booking_date
    or new.booking_time is distinct from old.booking_time
    or new.booking_end_time is distinct from old.booking_end_time
    or new.price is distinct from old.price
  then
    raise exception using errcode = '42501', message = 'Booking details cannot be changed';
  end if;

  if auth.uid() = old.consumer_id and actor_role = 'consumer' then
    if not (
      (old.status = 'pending' and new.status = 'cancelled')
      or (
        old.status = 'accepted'
        and new.status = 'cancelled'
        and not exists (
          select 1 from public.payments
          where booking_id = old.id and status = 'paid'
        )
      )
    ) then
      raise exception using errcode = '42501', message = 'Consumers can only cancel eligible bookings';
    end if;
  elsif auth.uid() = old.provider_id and actor_role = 'provider' then
    if not (
      (old.status = 'pending' and new.status in ('accepted', 'rejected'))
      or (
        old.status = 'accepted'
        and new.status = 'completed'
        and exists (
          select 1 from public.payments
          where booking_id = old.id and status = 'paid'
        )
      )
    ) then
      raise exception using errcode = '42501', message = 'Invalid provider booking transition';
    end if;
  elsif actor_role = 'admin' then
    if new.status not in ('pending', 'accepted', 'rejected', 'completed', 'cancelled')
      or (
        new.status = 'completed'
        and not exists (
          select 1 from public.payments
          where booking_id = old.id and status = 'paid'
        )
      )
    then
      raise exception using errcode = '42501', message = 'Invalid administrator booking transition';
    end if;
  else
    raise exception using errcode = '42501', message = 'Booking access denied';
  end if;

  if new.status = 'completed' then
    new.completed_at := coalesce(new.completed_at, now());
  else
    new.completed_at := null;
  end if;
  return new;
end;
$$;

drop trigger if exists bookings_enforce_rules on public.bookings;
create trigger bookings_enforce_rules before insert or update on public.bookings
for each row execute function public.enforce_booking_rules();

create or replace function public.record_simulated_payment(
  p_booking_id uuid,
  p_outcome text default 'paid'
)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  booking_row public.bookings%rowtype;
  payment_row public.payments%rowtype;
begin
  if auth.uid() is null or public.current_profile_role() <> 'consumer' then
    raise exception using errcode = '42501', message = 'Consumer authentication required';
  end if;
  if p_outcome not in ('paid', 'failed') then
    raise exception using errcode = '22023', message = 'Outcome must be paid or failed';
  end if;
  select * into booking_row from public.bookings
  where id = p_booking_id and consumer_id = auth.uid()
  for update;
  if not found then
    raise exception using errcode = 'P0002', message = 'Booking not found';
  end if;
  if booking_row.status <> 'accepted' then
    raise exception using errcode = 'P0001', message = 'Only accepted bookings can be paid';
  end if;
  if exists (
    select 1 from public.payments
    where booking_id = booking_row.id and status = 'paid'
  ) then
    raise exception using errcode = 'P0001', message = 'Booking has already been paid';
  end if;

  insert into public.payments (
    booking_id, payer_id, payee_id, amount, status, simulated,
    transaction_reference, paid_at
  )
  values (
    booking_row.id, booking_row.consumer_id, booking_row.provider_id,
    booking_row.price, p_outcome, true, 'SIM-' || gen_random_uuid()::text,
    case when p_outcome = 'paid' then now() else null end
  )
  returning * into payment_row;
  return to_jsonb(payment_row);
end;
$$;

revoke all on function public.current_profile_role() from public, anon;
grant execute on function public.current_profile_role() to authenticated;
revoke all on function public.handle_new_auth_user() from public, anon, authenticated;
revoke all on function public.enforce_booking_rules() from public, anon, authenticated;
revoke all on function public.record_simulated_payment(uuid, text) from public, anon, authenticated;
grant execute on function public.record_simulated_payment(uuid, text) to authenticated;

revoke all on public.profiles, public.profile_directory, public.services,
  public.service_categories, public.bookings, public.messages, public.payments
from anon, authenticated;
grant select on public.profile_directory to authenticated;
grant select on public.profiles, public.services, public.service_categories,
  public.bookings, public.messages, public.payments to authenticated;
grant update (name, postcode, role) on public.profiles to authenticated;
grant insert (name, category, description, price, duration_minutes, availability_text, is_active, provider_id)
  on public.services to authenticated;
grant update (name, category, description, price, duration_minutes, availability_text, is_active)
  on public.services to authenticated;
grant insert (name) on public.service_categories to authenticated;
grant update, delete on public.service_categories to authenticated;
grant insert (service_id, provider_id, consumer_id, booking_date, booking_time, booking_end_time, status, price)
  on public.bookings to authenticated;
grant update (status) on public.bookings to authenticated;
grant insert (sender_id, receiver_id, booking_id, content) on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;
grant delete on public.messages to authenticated;
grant usage on schema public to authenticated;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
    and not exists (
      select 1 from pg_publication_tables
      where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'messages'
    )
  then
    alter publication supabase_realtime add table public.messages;
  end if;
end;
$$;
