-- Run this SQL in Supabase SQL Editor.
create table if not exists public.guestbook (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 30),
  message text not null check (char_length(message) between 1 and 500),
  created_at timestamptz not null default now()
);
create table if not exists public.rsvps (
  id bigint generated always as identity primary key,
  name text not null check (char_length(name) between 1 and 40),
  attendance text not null check (attendance in ('참석','불참')),
  guests integer not null default 0 check (guests between 0 and 5),
  note text not null default '' check (char_length(note) <= 500),
  created_at timestamptz not null default now()
);
alter table public.guestbook enable row level security;
alter table public.rsvps enable row level security;
-- Anyone can add and read guestbook entries. No public update/delete policy.
create policy "public can read guestbook" on public.guestbook for select to anon, authenticated using (true);
create policy "public can add guestbook" on public.guestbook for insert to anon, authenticated with check (true);
-- Anyone can submit an RSVP, but only authenticated admins can read them.
create policy "public can submit rsvp" on public.rsvps for insert to anon, authenticated with check (true);
-- Replace the email below with the one shared by the couple for admin sign-in.
create policy "only couple admin can read rsvps"
on public.rsvps for select to authenticated
using ((auth.jwt() ->> 'email') = 'REPLACE_WITH_ADMIN_EMAIL');
