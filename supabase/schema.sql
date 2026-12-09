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

