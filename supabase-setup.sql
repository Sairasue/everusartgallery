-- =====================================================================
-- supabase-setup.sql — run this ONCE in Supabase: SQL Editor -> New query -> paste -> Run
--
-- It creates:
--   * artworks : artist uploads (they start as 'pending' until YOU approve them)
--   * bookings : real-life tour requests
--   * a public storage bucket called 'artworks' for the photos and .glb models
--
-- Safety rules built in:
--   * visitors can only SEND pending artworks / new bookings
--   * visitors can only READ artworks that are 'approved'
--   * the artist's email is never readable by visitors
--   * only you (a logged-in owner) can approve, reject or delete
-- =====================================================================

-- ---------- 1. Artworks ----------
create table if not exists public.artworks (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  type        text not null check (type in ('painting', 'sculpture')),
  category    text check (category in ('painting-wall', 'impressionist', 'modern', 'classical')),
  title       text not null,
  artist      text not null,
  email       text,
  year        text,
  description text,
  image_path  text not null,
  model_path  text,
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected'))
);

alter table public.artworks enable row level security;

drop policy if exists "anyone can submit pending artwork" on public.artworks;
create policy "anyone can submit pending artwork" on public.artworks
  for insert to anon with check (status = 'pending');

drop policy if exists "anyone can read approved artwork" on public.artworks;
create policy "anyone can read approved artwork" on public.artworks
  for select to anon using (status = 'approved');

drop policy if exists "owner manages artworks" on public.artworks;
create policy "owner manages artworks" on public.artworks
  for all to authenticated using (true) with check (true);

revoke all on public.artworks from anon;
grant insert on public.artworks to anon;
-- visitors may read every column EXCEPT email
grant select (id, created_at, type, category, title, artist, year, description, image_path, model_path, status)
  on public.artworks to anon;
grant select, insert, update, delete on public.artworks to authenticated;

-- ---------- 2. Tour bookings ----------
create table if not exists public.bookings (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  name        text not null,
  email       text not null,
  phone       text,
  visit_date  date not null,
  visit_time  text not null,
  visitors    int  not null check (visitors between 1 and 50),
  tour_type   text,
  notes       text,
  status      text not null default 'new'
);

alter table public.bookings enable row level security;

drop policy if exists "anyone can book a tour" on public.bookings;
create policy "anyone can book a tour" on public.bookings
  for insert to anon with check (status = 'new');

drop policy if exists "owner manages bookings" on public.bookings;
create policy "owner manages bookings" on public.bookings
  for all to authenticated using (true) with check (true);

revoke all on public.bookings from anon;
grant insert on public.bookings to anon;
grant select, insert, update, delete on public.bookings to authenticated;

-- ---------- 3. Storage bucket for the photos and 3D models (max 50 MB per file) ----------
insert into storage.buckets (id, name, public, file_size_limit)
values ('artworks', 'artworks', true, 52428800)
on conflict (id) do update set public = true, file_size_limit = 52428800;

drop policy if exists "anyone can upload artwork files" on storage.objects;
create policy "anyone can upload artwork files" on storage.objects
  for insert to anon with check (bucket_id = 'artworks');

drop policy if exists "owner can delete artwork files" on storage.objects;
create policy "owner can delete artwork files" on storage.objects
  for delete to authenticated using (bucket_id = 'artworks');

-- =====================================================================
-- AFTER RUNNING THIS:
--   1. Authentication -> Users -> "Add user" : create YOUR owner login (email + password).
--   2. Project Settings -> API : copy the Project URL and the "anon public" key into config.js.
--   3. Open admin.html on your website, log in, and approve the pending artworks.
-- =====================================================================
