-- FlexiTask coursework schema. Apply only to a new Supabase project.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'provider', 'consumer')),
  name text not null,
  email text not null unique,
  postcode text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.service_categories (
  name text primary key,
  created_at timestamptz not null default now(),
  constraint service_categories_name_not_empty check (length(btrim(name)) > 0)
);

insert into public.service_categories (name)
values ('Food'), ('Beauty'), ('Home Services'), ('Tutoring'), ('Cleaning'), ('Pet Care'), ('Other')
on conflict (name) do nothing;

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  category text not null references public.service_categories(name) on update cascade on delete restrict,
  description text not null,
  price numeric(10,2) not null check (price >= 0),
  duration_minutes integer not null check (duration_minutes > 0),
  availability_text text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete cascade,
  provider_id uuid not null references public.profiles(id) on delete cascade,
  consumer_id uuid not null references public.profiles(id) on delete cascade,
  booking_date date not null,
  booking_time time not null,
  booking_end_time time not null,
  status text not null check (status in ('pending', 'accepted', 'rejected', 'completed', 'cancelled')) default 'pending',
  price numeric(10,2) not null check (price >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  sender_id uuid not null references public.profiles(id) on delete cascade,
  receiver_id uuid not null references public.profiles(id) on delete cascade,
  booking_id uuid references public.bookings(id) on delete set null,
  content text not null,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  payer_id uuid not null references public.profiles(id) on delete cascade,
  payee_id uuid not null references public.profiles(id) on delete cascade,
  amount numeric(10,2) not null check (amount >= 0),
  status text not null check (status in ('pending', 'paid', 'failed')) default 'pending',
  simulated boolean not null default true,
  transaction_reference text not null,
  paid_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.payments
  add column if not exists simulated boolean not null default true;

alter table public.payments
  drop constraint if exists payments_booking_id_key;

create unique index if not exists idx_payments_one_paid_per_booking
  on public.payments(booking_id) where status = 'paid';
create index if not exists idx_profiles_role on public.profiles(role);
create index if not exists idx_services_provider_id on public.services(provider_id);
create index if not exists idx_services_category on public.services(category);
create index if not exists idx_bookings_provider_id on public.bookings(provider_id);
create index if not exists idx_bookings_consumer_id on public.bookings(consumer_id);
create index if not exists idx_messages_participants on public.messages(sender_id, receiver_id);
create index if not exists idx_messages_booking_id on public.messages(booking_id);
create index if not exists idx_payments_payer_id on public.payments(payer_id);
create index if not exists idx_payments_payee_id on public.payments(payee_id);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
for each row execute function public.set_updated_at();

drop trigger if exists services_set_updated_at on public.services;
create trigger services_set_updated_at before update on public.services
for each row execute function public.set_updated_at();

drop trigger if exists bookings_set_updated_at on public.bookings;
create trigger bookings_set_updated_at before update on public.bookings
for each row execute function public.set_updated_at();

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  safe_role text := lower(coalesce(new.raw_user_meta_data ->> 'role', 'consumer'));
begin
  if safe_role not in ('consumer', 'provider') then
    safe_role := 'consumer';
  end if;

  insert into public.profiles (id, role, name, email, postcode)
  values (
    new.id,
    safe_role,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''), split_part(new.email, '@', 1)),
    new.email,
    nullif(new.raw_user_meta_data ->> 'postcode', '')
  )
  on conflict (id) do update
  set role = public.profiles.role,
      name = excluded.name,
      email = excluded.email,
      postcode = excluded.postcode;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.service_categories enable row level security;
alter table public.bookings enable row level security;
alter table public.messages enable row level security;
alter table public.payments enable row level security;

-- Legacy policies from the original app are removed to prevent expanded
-- roles or write access outside the simplified coursework model.
drop policy if exists "Users can insert their own profile" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
drop policy if exists "Admins can verify profiles" on public.profiles;
drop policy if exists "Providers manage their own services" on public.services;
drop policy if exists "Providers update their own services" on public.services;
drop policy if exists "Providers delete their own services" on public.services;
drop policy if exists "Consumers can create their own payments" on public.payments;
drop policy if exists "Participants can update payments" on public.payments;
drop policy if exists "Anyone can view services" on public.services;
drop policy if exists "Anyone can read services" on public.services;
drop policy if exists "Public services are viewable by everyone" on public.services;
drop policy if exists "Services are viewable by everyone" on public.services;
drop policy if exists "Anyone can view bookings" on public.bookings;
drop policy if exists "Users can view all bookings" on public.bookings;
drop policy if exists "Users can view their bookings" on public.bookings;
drop policy if exists "Users can update bookings" on public.bookings;
drop policy if exists "Users can update their bookings" on public.bookings;
drop policy if exists "Booking participants can update" on public.bookings;
drop policy if exists "Anyone can view messages" on public.messages;
drop policy if exists "Users can view messages" on public.messages;
drop policy if exists "Users can view their messages" on public.messages;
drop policy if exists "Users can send messages" on public.messages;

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

drop policy if exists "authenticated read profiles" on public.profiles;
drop policy if exists "users read own profiles" on public.profiles;
create policy "users read own profiles" on public.profiles
for select to authenticated
using (auth.uid() = id or public.current_profile_role() = 'admin');

drop policy if exists "users update own basic profile" on public.profiles;
create policy "users update own basic profile" on public.profiles
for update to authenticated
using (auth.uid() = id)
with check (auth.uid() = id and role = public.current_profile_role());

drop policy if exists "admins manage profiles" on public.profiles;
drop policy if exists "admins update other profiles" on public.profiles;
create policy "admins update other profiles" on public.profiles
for update to authenticated
using (
  public.current_profile_role() = 'admin'
  and auth.uid() <> id
)
with check (
  public.current_profile_role() = 'admin'
  and auth.uid() <> id
);

drop policy if exists "active services readable" on public.services;
create policy "active services readable" on public.services
for select to authenticated using (is_active = true or provider_id = auth.uid() or public.current_profile_role() = 'admin');

drop policy if exists "providers manage own services" on public.services;
create policy "providers manage own services" on public.services
for all to authenticated
using (provider_id = auth.uid() and public.current_profile_role() = 'provider')
with check (provider_id = auth.uid() and public.current_profile_role() = 'provider');

drop policy if exists "admins manage services" on public.services;
create policy "admins manage services" on public.services
for all to authenticated
using (public.current_profile_role() = 'admin')
with check (public.current_profile_role() = 'admin');

drop policy if exists "authenticated read service categories" on public.service_categories;
create policy "authenticated read service categories" on public.service_categories
for select to authenticated using (true);

drop policy if exists "providers create service categories" on public.service_categories;
create policy "providers create service categories" on public.service_categories
for insert to authenticated
with check (public.current_profile_role() = 'provider');

drop policy if exists "admins manage service categories" on public.service_categories;
create policy "admins manage service categories" on public.service_categories
for all to authenticated
using (public.current_profile_role() = 'admin')
with check (public.current_profile_role() = 'admin');

drop policy if exists "booking participants read" on public.bookings;
create policy "booking participants read" on public.bookings
for select to authenticated
using (consumer_id = auth.uid() or provider_id = auth.uid() or public.current_profile_role() = 'admin');

drop policy if exists "consumers create bookings" on public.bookings;
create policy "consumers create bookings" on public.bookings
for insert to authenticated
with check (
  consumer_id = auth.uid()
  and public.current_profile_role() = 'consumer'
  and status = 'pending'
  and booking_end_time > booking_time
  and exists (
    select 1
    from public.services service
    where service.id = bookings.service_id
      and service.provider_id = bookings.provider_id
      and service.price = bookings.price
      and service.is_active
  )
);

drop policy if exists "participants update bookings" on public.bookings;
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

drop policy if exists "admins update bookings" on public.bookings;
create policy "admins update bookings" on public.bookings
for update to authenticated
using (public.current_profile_role() = 'admin')
with check (public.current_profile_role() = 'admin');

drop policy if exists "message participants read" on public.messages;
create policy "message participants read" on public.messages
for select to authenticated using (sender_id = auth.uid() or receiver_id = auth.uid());

drop policy if exists "users send messages" on public.messages;
create policy "users send messages" on public.messages
for insert to authenticated
with check (
  sender_id = auth.uid()
  and booking_id is not null
  and exists (
    select 1
    from public.bookings booking
    where booking.id = messages.booking_id
      and (
        (booking.consumer_id = auth.uid() and booking.provider_id = messages.receiver_id)
        or (booking.provider_id = auth.uid() and booking.consumer_id = messages.receiver_id)
      )
  )
);

drop policy if exists "receivers mark messages read" on public.messages;
create policy "receivers mark messages read" on public.messages
for update to authenticated
using (receiver_id = auth.uid())
with check (receiver_id = auth.uid());

drop policy if exists "senders delete messages" on public.messages;
create policy "senders delete messages" on public.messages
for delete to authenticated
using (sender_id = auth.uid());

drop policy if exists "payment participants read" on public.payments;
create policy "payment participants read" on public.payments
for select to authenticated
using (payer_id = auth.uid() or payee_id = auth.uid() or public.current_profile_role() = 'admin');

drop policy if exists "consumers create simulated payments" on public.payments;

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

    select * into service_row
    from public.services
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
create trigger bookings_enforce_rules
before insert or update on public.bookings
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

  select * into booking_row
  from public.bookings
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
    booking_row.id,
    booking_row.consumer_id,
    booking_row.provider_id,
    booking_row.price,
    p_outcome,
    true,
    'SIM-' || gen_random_uuid()::text,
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
