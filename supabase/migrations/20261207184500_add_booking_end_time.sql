alter table public.bookings
  add column if not exists booking_end_time time;

update public.bookings
set booking_end_time = booking_time + interval '1 hour'
where booking_end_time is null;

alter table public.bookings
  alter column booking_end_time set not null;
