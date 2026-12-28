-- Purusharth Studio — Initial Postgres 17 + pgvector Schema
-- Auth: Clerk (Third-Party Auth JWT; user IDs are TEXT strings like 'user_2abc...')
-- Storage: Hybrid Cloudflare R2 (pending/, thumbs/, selfies/) + Studio NAS via Cloudflare Tunnel (originals/)
-- AI: Self-hosted Python InsightFace worker (512-d ArcFace vectors in pgvector) polling public.background_jobs

create extension if not exists "pgcrypto";
create extension if not exists "vector";

-- ---------------------------------------------------------------------------
-- 1. Enums
-- ---------------------------------------------------------------------------
create type public.studio_role as enum ('owner_admin', 'staff');
create type public.event_role as enum ('admin', 'full', 'guest', 'staff');
create type public.account_status as enum ('active', 'suspended', 'deactivated');
create type public.font_theme as enum ('quiet-luxury', 'romantic-warm', 'modern-studio', 'classic-heritage');
create type public.event_access_mode as enum ('private', 'guest_selfie', 'full_access');
create type public.event_status as enum ('live', 'indexing', 'delivered', 'archived');
create type public.photo_source as enum ('studio_web', 'studio_mobile', 'nas_watch', 'guest');
create type public.moderation_status as enum ('pending', 'approved', 'rejected');
create type public.quality_flag as enum ('sharp', 'blurry', 'duplicate');
create type public.ai_status as enum ('waiting', 'queued', 'indexed', 'failed');
create type public.original_location as enum ('r2_pending', 'nas_synced', 'purged');
create type public.job_type as enum ('generate_thumb', 'nas_pull', 'ai_face_index', 'purge_expired', 'archive_event');
create type public.job_status as enum ('queued', 'running', 'completed', 'failed');

-- ---------------------------------------------------------------------------
-- 2. Utility triggers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- Helper reading the Clerk user ID from verified JWT ("sub" claim)
create or replace function public.current_clerk_user_id()
returns text
language sql
stable
as $$
  select nullif(auth.jwt() ->> 'sub', '');
$$;

-- ---------------------------------------------------------------------------
-- 3. Core Tables
-- ---------------------------------------------------------------------------
create table public.studio_policies (
  id smallint primary key default 1 check (id = 1),
  default_guest_quota_bytes bigint not null default 2147483648,   -- 2 GB
  default_full_quota_bytes bigint not null default 5368709120,    -- 5 GB
  enforce_upload_limits boolean not null default false,           -- Future rollout toggle
  require_guest_approval boolean not null default true,
  require_full_approval boolean not null default true,
  auto_approve_staff boolean not null default true,
  auto_flag_blurry boolean not null default true,
  quarantine_retention_days integer not null default 30,          -- Pending/rejected purge window
  event_archive_after_months integer not null default 12,         -- Delivered -> archived window
  default_download_quality text not null default 'original' check (default_download_quality in ('original', 'web')),
  updated_by text,
  updated_at timestamptz not null default now()
);

create trigger trg_studio_policies_updated_at
  before update on public.studio_policies
  for each row execute function public.set_updated_at();

create table public.profiles (
  id text primary key, -- Clerk user_id (e.g. 'user_2abc...')
  full_name text not null,
  email text unique,
  phone text,
  avatar_url text,
  studio_role public.studio_role,
  staff_auto_approve boolean not null default true,
  font_theme public.font_theme not null default 'quiet-luxury',
  storage_quota_bytes bigint, -- NULL falls back to studio_policies default by role
  status public.account_status not null default 'active',
  last_active_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger trg_profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  event_date date not null,
  category text not null default 'Wedding',
  invite_code text not null unique check (char_length(invite_code) = 6 and invite_code = upper(invite_code)),
  access_mode public.event_access_mode not null default 'guest_selfie',
  allow_guest_uploads boolean not null default true,
  status public.event_status not null default 'live',
  cover_photo_id uuid,
  nas_relative_path text, -- e.g. 'Events/Vidhi-Raj'
  delivered_at timestamptz,
  archived_at timestamptz,
  created_by text not null references public.profiles(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index idx_events_status on public.events(status);
create index idx_events_date on public.events(event_date desc);

create trigger trg_events_updated_at
  before update on public.events
  for each row execute function public.set_updated_at();

create table public.event_folders (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  is_public_highlight boolean not null default false,
  created_at timestamptz not null default now(),
  unique (event_id, name)
);

create index idx_event_folders_event on public.event_folders(event_id, sort_order);

create table public.event_members (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  user_id text not null references public.profiles(id) on delete cascade,
  role public.event_role not null default 'guest',
  muted boolean not null default false,
  joined_at timestamptz not null default now(),
  unique (event_id, user_id)
);

create index idx_event_members_user on public.event_members(user_id);
create index idx_event_members_event_role on public.event_members(event_id, role);

create table public.photos (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  folder_id uuid references public.event_folders(id) on delete set null,
  uploaded_by text not null references public.profiles(id),
  source public.photo_source not null default 'guest',
  filename text not null,
  mime_type text not null,
  file_size_bytes bigint not null check (file_size_bytes >= 0),
  width integer,
  height integer,

  -- Hybrid Storage: R2 (pending/thumbs) + Studio NAS (originals via Cloudflare Tunnel)
  storage_key_pending text,          -- r2: pending/{event_id}/{uploader_id}/{photo_id}.{ext}
  storage_key_thumb text,            -- r2: events/{event_id}/thumbs/{photo_id}.webp
  nas_relative_path text,            -- nas: Events/{slug}/{folder}/{photo_id}.{ext}
  original_location public.original_location not null default 'r2_pending',

  -- Moderation quarantine (guest/full uploads NEVER enter gallery or AI until approved)
  moderation_status public.moderation_status not null default 'pending',
  rejection_reason text,
  reviewed_by text references public.profiles(id),
  reviewed_at timestamptz,
  purge_after timestamptz,           -- Set to now() + 30 days on pending/rejected

  -- Future per-user quota accounting (FALSE for studio deliveries)
  counts_toward_user_quota boolean not null default true,

  -- Quality & AI Face Match status
  quality_flag public.quality_flag,
  ai_status public.ai_status not null default 'waiting',
  captured_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.events
  add constraint fk_events_cover_photo
  foreign key (cover_photo_id) references public.photos(id) on delete set null;

create index idx_photos_event_mod_date on public.photos(event_id, moderation_status, captured_at desc, created_at desc);
create index idx_photos_folder on public.photos(folder_id) where moderation_status = 'approved';
create index idx_photos_uploader_quota on public.photos(uploaded_by)
  where counts_toward_user_quota = true and moderation_status in ('pending', 'approved');
create index idx_photos_purge_due on public.photos(purge_after)
  where purge_after is not null and original_location <> 'purged';

create trigger trg_photos_updated_at
  before update on public.photos
  for each row execute function public.set_updated_at();

create table public.favourites (
  user_id text not null references public.profiles(id) on delete cascade,
  photo_id uuid not null references public.photos(id) on delete cascade,
  is_album_pick boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (user_id, photo_id)
);

create index idx_favourites_photo on public.favourites(photo_id);

-- ---------------------------------------------------------------------------
-- 4. AI Face Profiles & Vector Matches (InsightFace 512-d ArcFace)
-- ---------------------------------------------------------------------------
create table public.face_profiles (
  id uuid primary key default gen_random_uuid(),
  owner_user_id text not null references public.profiles(id) on delete cascade,
  label text not null,
  relation text not null default 'Self',
  is_primary boolean not null default false,
  selfie_storage_key text not null, -- r2: selfies/{user_id}/{face_profile_id}.jpg
  embedding vector(512),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index idx_face_profiles_one_primary
  on public.face_profiles(owner_user_id)
  where is_primary = true;

create index idx_face_profiles_embedding
  on public.face_profiles using hnsw (embedding vector_cosine_ops);

create trigger trg_face_profiles_updated_at
  before update on public.face_profiles
  for each row execute function public.set_updated_at();

create table public.face_detections (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references public.photos(id) on delete cascade,
  bbox jsonb not null, -- {x, y, w, h}
  embedding vector(512) not null,
  created_at timestamptz not null default now()
);

create index idx_face_detections_photo on public.face_detections(photo_id);
create index idx_face_detections_embedding
  on public.face_detections using hnsw (embedding vector_cosine_ops);

create table public.face_matches (
  photo_id uuid not null references public.photos(id) on delete cascade,
  face_profile_id uuid not null references public.face_profiles(id) on delete cascade,
  confidence real not null check (confidence >= 0 and confidence <= 1),
  created_at timestamptz not null default now(),
  primary key (photo_id, face_profile_id)
);

create index idx_face_matches_profile on public.face_matches(face_profile_id);

-- ---------------------------------------------------------------------------
-- 5. Notifications, Studio Worker Queue & Append-Only Audit Log
-- ---------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id text not null references public.profiles(id) on delete cascade,
  event_id uuid references public.events(id) on delete cascade,
  type text not null,
  title text not null,
  body text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_notifications_user_unread on public.notifications(user_id, created_at desc) where read_at is null;

create table public.background_jobs (
  id uuid primary key default gen_random_uuid(),
  job_type public.job_type not null,
  event_id uuid references public.events(id) on delete cascade,
  photo_id uuid references public.photos(id) on delete cascade,
  payload jsonb not null default '{}'::jsonb,
  status public.job_status not null default 'queued',
  attempts integer not null default 0,
  max_attempts integer not null default 3,
  last_error text,
  locked_by text,
  run_after timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now()
);

create index idx_jobs_poll on public.background_jobs(status, run_after, job_type) where status = 'queued';

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id text references public.profiles(id) on delete set null,
  action text not null, -- e.g. 'photo.approved', 'photo.rejected', 'role.changed', 'quota.updated', 'event.archived'
  target_type text not null,
  target_id text not null,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create index idx_audit_logs_target on public.audit_logs(target_type, target_id, created_at desc);
create index idx_audit_logs_actor on public.audit_logs(actor_id, created_at desc);

-- Prevent UPDATE/DELETE on audit_logs (immutable compliance trail)
create or replace function public.prevent_audit_log_mutation()
returns trigger
language plpgsql
as $$
begin
  raise exception 'audit_logs is append-only';
end;
$$;

create trigger trg_audit_logs_immutable
  before update or delete on public.audit_logs
  for each row execute function public.prevent_audit_log_mutation();

-- ---------------------------------------------------------------------------
-- 6. Helper RPCs (Quotas & Safe Worker Job Claiming)
-- ---------------------------------------------------------------------------
create or replace function public.get_user_quota_usage_bytes(p_user_id text)
returns bigint
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(sum(file_size_bytes), 0)::bigint
  from public.photos
  where uploaded_by = p_user_id
    and counts_toward_user_quota = true
    and moderation_status in ('pending', 'approved');
$$;

-- Called exclusively by the Studio PC Python worker using service_role key
create or replace function public.claim_next_jobs(
  p_worker_id text,
  p_job_types public.job_type[],
  p_limit integer default 10
)
returns setof public.background_jobs
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  with next_batch as (
    select id
    from public.background_jobs
    where status = 'queued'
      and job_type = any(p_job_types)
      and run_after <= now()
      and attempts < max_attempts
    order by run_after asc, created_at asc
    limit greatest(1, least(p_limit, 50))
    for update skip locked
  )
  update public.background_jobs j
  set status = 'running',
      attempts = j.attempts + 1,
      locked_by = p_worker_id,
      started_at = now()
  from next_batch
  where j.id = next_batch.id
  returning j.*;
end;
$$;

revoke execute on function public.claim_next_jobs(text, public.job_type[], integer) from public, anon, authenticated;
