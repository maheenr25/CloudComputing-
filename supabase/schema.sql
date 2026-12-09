-- FlexiTask database foundation.
-- Apply this file to a new Supabase project only.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null default '',
  role text not null default 'consumer' check (role in ('consumer', 'provider', 'admin')),
  postcode text,
  created_at timestamptz not null default now()
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  provider_id uuid not null references public.profiles(id) on delete restrict,
  title text not null,
  description text,
  price numeric(10, 2) not null check (price >= 0),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  service_id uuid not null references public.services(id) on delete restrict,
  consumer_id uuid not null references public.profiles(id) on delete restrict,
  status text not null default 'pending' check (status in ('pending', 'accepted', 'declined', 'completed', 'cancelled')),
  scheduled_for timestamptz,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, name, email, role, postcode)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', ''),
    coalesce(new.email, ''),
    case
      when new.raw_user_meta_data ->> 'role' in ('consumer', 'provider')
        then new.raw_user_meta_data ->> 'role'
      else 'consumer'
    end,
    nullif(new.raw_user_meta_data ->> 'postcode', '')
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

create policy "Users can read their own profile"
  on public.profiles for select
  using (id = auth.uid());

create policy "Users can create their own profile"
  on public.profiles for insert
  with check (id = auth.uid());

create policy "Users can update their own profile"
  on public.profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "Anyone authenticated can read active services"
  on public.services for select
  to authenticated
  using (active = true or provider_id = auth.uid());

create policy "Providers can create their own services"
  on public.services for insert
  with check (provider_id = auth.uid());

create policy "Providers can update their own services"
  on public.services for update
  using (provider_id = auth.uid())
  with check (provider_id = auth.uid());

create policy "Booking participants can read bookings"
  on public.bookings for select
  using (
    consumer_id = auth.uid()
    or exists (
      select 1 from public.services
      where services.id = bookings.service_id
        and services.provider_id = auth.uid()
    )
  );

create policy "Consumers can create their own bookings"
  on public.bookings for insert
  with check (consumer_id = auth.uid());

create or replace function public.validate_booking_update()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
declare
  actor_role text;
  actor_is_provider boolean;
begin
  if new.service_id <> old.service_id or new.consumer_id <> old.consumer_id then
    raise exception 'Booking ownership and service cannot be changed';
  end if;

  select role into actor_role
  from public.profiles
  where id = auth.uid();

  actor_is_provider := exists (
    select 1
    from public.services
    where id = old.service_id
      and provider_id = auth.uid()
  );

  if actor_role = 'admin' then
    if not (
      (old.status = 'pending' and new.status in ('accepted', 'declined', 'cancelled'))
      or (old.status = 'accepted' and new.status in ('completed', 'cancelled'))
      or (new.status = old.status)
    ) then
      raise exception 'Invalid booking status transition';
    end if;
  elsif actor_is_provider then
    if not (
      (old.status = 'pending' and new.status in ('accepted', 'declined'))
      or (old.status = 'accepted' and new.status = 'completed')
      or (new.status = old.status)
    ) then
      raise exception 'Providers may only accept, decline, or complete bookings';
    end if;
  elsif old.consumer_id = auth.uid() then
    if not (
      (old.status in ('pending', 'accepted') and new.status = 'cancelled')
      or (new.status = old.status)
    ) then
      raise exception 'Consumers may only cancel pending or accepted bookings';
    end if;
  else
    raise exception 'Only booking participants may update a booking';
  end if;

  return new;
end;
$$;

drop trigger if exists validate_booking_update on public.bookings;
create trigger validate_booking_update
  before update on public.bookings
  for each row execute procedure public.validate_booking_update();

create policy "Booking participants can update bookings"
  on public.bookings for update
  using (
    consumer_id = auth.uid()
    or exists (
      select 1 from public.services
      where services.id = bookings.service_id
        and services.provider_id = auth.uid()
    )
    or exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
        and profiles.role = 'admin'
    )
  )
  with check (
    consumer_id = auth.uid()
    or exists (
      select 1 from public.services
      where services.id = bookings.service_id
        and services.provider_id = auth.uid()
    )
    or exists (
      select 1 from public.profiles
      where profiles.id = auth.uid()
        and profiles.role = 'admin'
    )
  );

