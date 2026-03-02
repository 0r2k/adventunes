-- AdvenTunes: RLS policies for Supabase Postgres
-- Run this AFTER `npm run prisma:push`

begin;

-- 1) Enable + force RLS on all app tables
alter table public."Category" enable row level security;
alter table public."Tag" enable row level security;
alter table public."Hymn" enable row level security;
alter table public."HymnTag" enable row level security;
alter table public."HymnSegment" enable row level security;
alter table public."HymnAudio" enable row level security;
alter table public."HymnTimeline" enable row level security;
alter table public."UserProfile" enable row level security;

alter table public."Category" force row level security;
alter table public."Tag" force row level security;
alter table public."Hymn" force row level security;
alter table public."HymnTag" force row level security;
alter table public."HymnSegment" force row level security;
alter table public."HymnAudio" force row level security;
alter table public."HymnTimeline" force row level security;
alter table public."UserProfile" force row level security;

-- 2) Permissions: public read only on catalog tables
revoke all on table
  public."Category",
  public."Tag",
  public."Hymn",
  public."HymnTag",
  public."HymnSegment",
  public."HymnAudio",
  public."HymnTimeline",
  public."UserProfile"
from anon, authenticated;

grant select on table
  public."Category",
  public."Tag",
  public."Hymn",
  public."HymnTag",
  public."HymnSegment",
  public."HymnAudio",
  public."HymnTimeline"
to anon, authenticated;

-- 3) Helper function used by policies
create or replace function public.is_hymn_published(hymn_id text)
returns boolean
language sql
stable
set search_path = public
as $$
  select exists (
    select 1
    from public."Hymn" h
    where h.id = hymn_id
      and h.status = 'PUBLISHED'::"HymnStatus"
  );
$$;

-- 4) Drop existing policies (safe rerun)
drop policy if exists category_public_read on public."Category";
drop policy if exists tag_public_read on public."Tag";
drop policy if exists hymn_public_read on public."Hymn";
drop policy if exists hymn_tag_public_read on public."HymnTag";
drop policy if exists hymn_segment_public_read on public."HymnSegment";
drop policy if exists hymn_audio_public_read on public."HymnAudio";
drop policy if exists hymn_timeline_public_read on public."HymnTimeline";

-- UserProfile: keep fully private by default
drop policy if exists user_profile_no_access on public."UserProfile";

-- 5) Read policies for public catalog
create policy category_public_read
on public."Category"
for select
to anon, authenticated
using (
  exists (
    select 1
    from public."Hymn" h
    where h."categoryId" = "Category".id
      and h.status = 'PUBLISHED'::"HymnStatus"
  )
);

create policy tag_public_read
on public."Tag"
for select
to anon, authenticated
using (
  exists (
    select 1
    from public."HymnTag" ht
    join public."Hymn" h on h.id = ht."hymnId"
    where ht."tagId" = "Tag".id
      and h.status = 'PUBLISHED'::"HymnStatus"
  )
);

create policy hymn_public_read
on public."Hymn"
for select
to anon, authenticated
using (status = 'PUBLISHED'::"HymnStatus");

create policy hymn_tag_public_read
on public."HymnTag"
for select
to anon, authenticated
using (public.is_hymn_published("hymnId"));

create policy hymn_segment_public_read
on public."HymnSegment"
for select
to anon, authenticated
using (public.is_hymn_published("hymnId"));

create policy hymn_audio_public_read
on public."HymnAudio"
for select
to anon, authenticated
using (public.is_hymn_published("hymnId"));

create policy hymn_timeline_public_read
on public."HymnTimeline"
for select
to anon, authenticated
using (public.is_hymn_published("hymnId"));

-- Explicit deny-style policy marker (optional, documents intent)
create policy user_profile_no_access
on public."UserProfile"
for all
to anon, authenticated
using (false)
with check (false);

commit;

-- OPTIONAL (future): if you map Clerk user id into JWT claim `clerk_user_id`,
-- replace user_profile_no_access with self-access policies like:
-- using ("clerkUserId" = auth.jwt()->>'clerk_user_id')
-- with check ("clerkUserId" = auth.jwt()->>'clerk_user_id');
