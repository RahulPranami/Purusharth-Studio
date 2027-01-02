-- =============================================================================
-- Purusharth Studio — Unified v1 Schema (Postgres 17 / Supabase Auth UUID)
-- =============================================================================
-- Tenancy: Single studio only (no studios / studio_id)
-- Roles:   studio_members (studio_admin | studio_staff)
--          event_members  (event_admin  | event_guest)
-- Showcase: Public work = events with is_public = true (studio staff/admin only)
-- Deferred: Storage sync internals, face-match / pgvector / analyzer jobs
-- =============================================================================

create extension if not exists pgcrypto with schema extensions;

-- Non-exposed schema for internal RLS predicates & trigger functions
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- Enums
-- -----------------------------------------------------------------------------
create type public.studio_role as enum ('studio_admin', 'studio_staff');
create type public.event_role as enum ('event_admin', 'event_guest');
create type public.profile_status as enum ('active', 'suspended');
create type public.event_status as enum ('live', 'delivering', 'delivered', 'archived');
create type public.media_type as enum ('photo', 'video');
create type public.moderation_status as enum ('pending', 'approved', 'rejected');
create type public.download_quality as enum ('original', 'web');
create type public.device_platform as enum ('ios', 'android', 'web');
create type public.inquiry_status as enum ('new', 'contacted', 'quoted', 'won', 'lost', 'spam');
create type public.quote_status as enum ('draft', 'sent', 'viewed', 'accepted', 'rejected', 'expired');
create type public.booking_status as enum ('tentative', 'confirmed', 'in_progress', 'completed', 'cancelled');
create type public.payment_type as enum ('advance', 'milestone', 'final', 'refund');
create type public.payment_method as enum ('upi', 'bank_transfer', 'cash', 'card', 'other');
create type public.payment_status as enum ('pending', 'received', 'failed', 'refunded');

-- -----------------------------------------------------------------------------
-- Generic Trigger Helpers
-- -----------------------------------------------------------------------------
create or replace function private.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := timezone('utc', now());
  return new;
end;
$$;

create or replace function private.prevent_audit_log_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_logs is append-only; % is not allowed', tg_op
    using errcode = '42501';
end;
$$;

-- -----------------------------------------------------------------------------
-- 1. Studio Policies (singleton id = 1)
-- -----------------------------------------------------------------------------
create table public.studio_policies (
  id integer primary key default 1 check (id = 1),
  default_guest_quota_bytes bigint not null default 2147483648 check (default_guest_quota_bytes >= 0),
  enforce_upload_limits boolean not null default false,
  auto_approve_staff boolean not null default true,
  auto_flag_blurry boolean not null default true,
  quarantine_retention_days integer not null default 30 check (quarantine_retention_days >= 1),
  event_archive_after_months integer not null default 12 check (event_archive_after_months >= 1),
  default_download_quality public.download_quality not null default 'original',
  updated_by uuid,
  updated_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 2. Profiles & Roles (native Supabase Auth UUIDs)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  email text,
  phone text check (phone is null or phone ~ '^\+[1-9][0-9]{6,14}$'),
  avatar_url text,
  font_theme text not null default 'modern-studio'
    check (font_theme in ('modern-studio', 'quiet-luxury', 'romantic-warm', 'classic-heritage')),
  storage_quota_bytes bigint not null default 2147483648 check (storage_quota_bytes >= 0),
  status public.profile_status not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

alter table public.studio_policies
  add constraint studio_policies_updated_by_fkey
  foreign key (updated_by) references public.profiles(id) on delete set null;

create table public.studio_members (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  role public.studio_role not null,
  auto_approve boolean not null default true,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 3. Role & Access Predicates (SECURITY DEFINER in non-exposed private schema)
-- -----------------------------------------------------------------------------
create or replace function private.is_studio_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.studio_members sm
    where sm.user_id = (select auth.uid())
      and sm.role = 'studio_admin'
  );
$$;

create or replace function private.is_studio_staff()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.studio_members sm
    where sm.user_id = (select auth.uid())
      and sm.role in ('studio_admin', 'studio_staff')
  );
$$;

create or replace function private.generate_event_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select upper(substring(replace(encode(extensions.gen_random_bytes(6), 'hex'), '0', 'X') from 1 for 8));
$$;

-- -----------------------------------------------------------------------------
-- 4. Events, Folders, Per-Event Members & Invites
-- -----------------------------------------------------------------------------
create table public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  event_code text not null default private.generate_event_code()
    check (event_code ~ '^[A-Z0-9]{6,10}$'),
  title text not null check (length(trim(title)) > 0),
  description text,
  category text not null default 'Wedding',
  event_date date,
  location text,
  status public.event_status not null default 'live',
  cover_media_id uuid,
  allow_guest_uploads boolean not null default true,
  is_public boolean not null default false,
  featured_order integer check (featured_order is null or featured_order >= 0),
  created_by uuid references public.profiles(id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index events_event_code_upper_uidx
  on public.events (upper(event_code));

create table public.event_folders (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  slug text not null check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  sort_order integer not null default 0,
  cover_media_id uuid,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create unique index event_folders_active_slug_uidx
  on public.event_folders (event_id, slug)
  where deleted_at is null;

create table public.event_members (
  event_id uuid not null references public.events(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.event_role not null default 'event_guest',
  invited_by uuid references public.profiles(id) on delete set null,
  joined_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (event_id, user_id)
);

create table public.event_invites (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  grant_role public.event_role not null default 'event_guest',
  max_uses integer check (max_uses is null or max_uses > 0),
  uses_count integer not null default 0 check (uses_count >= 0),
  expires_at timestamptz,
  revoked_at timestamptz,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  check (max_uses is null or uses_count <= max_uses)
);

-- Event-scoped RLS predicates (defined after events & event_members exist)
create or replace function private.is_event_admin(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.is_studio_staff())
    or exists (
      select 1
      from public.event_members em
      where em.event_id = p_event_id
        and em.user_id = (select auth.uid())
        and em.role = 'event_admin'
    );
$$;

create or replace function private.is_event_member(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (select private.is_studio_staff())
    or exists (
      select 1
      from public.event_members em
      where em.event_id = p_event_id
        and em.user_id = (select auth.uid())
    );
$$;

create or replace function private.can_view_event(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.events e
    where e.id = p_event_id
      and e.deleted_at is null
      and (
        e.is_public = true
        or (select private.is_studio_staff())
        or exists (
          select 1
          from public.event_members em
          where em.event_id = e.id
            and em.user_id = (select auth.uid())
        )
      )
  );
$$;

-- -----------------------------------------------------------------------------
-- 5. Media (storage-agnostic, photos + videos) & Favourites
-- -----------------------------------------------------------------------------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  folder_id uuid references public.event_folders(id) on delete set null,
  media_type public.media_type not null default 'photo',
  storage_provider text,
  object_key text,
  thumb_key text,
  external_url text,
  mime_type text,
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  width integer check (width is null or width > 0),
  height integer check (height is null or height > 0),
  duration_seconds numeric(10, 2) check (duration_seconds is null or duration_seconds >= 0),
  checksum_sha256 text check (checksum_sha256 is null or checksum_sha256 ~ '^[0-9a-fA-F]{64}$'),
  caption text not null default '',
  captured_at timestamptz,
  uploaded_by uuid references public.profiles(id) on delete set null,
  moderation_status public.moderation_status not null default 'pending',
  rejection_reason text,
  moderated_by uuid references public.profiles(id) on delete set null,
  moderated_at timestamptz,
  counts_toward_user_quota boolean not null default true,
  sort_order integer not null default 0,
  expires_at timestamptz,
  purge_after timestamptz,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (object_key is not null or external_url is not null)
);

-- Wire circular cover_media_id FKs now that public.media exists
alter table public.events
  add constraint events_cover_media_id_fkey
  foreign key (cover_media_id) references public.media(id) on delete set null;

alter table public.event_folders
  add constraint event_folders_cover_media_id_fkey
  foreign key (cover_media_id) references public.media(id) on delete set null;

create table public.favourites (
  user_id uuid not null references public.profiles(id) on delete cascade,
  media_id uuid not null references public.media(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, media_id)
);

-- -----------------------------------------------------------------------------
-- 6. Notifications, Push Tokens & Preferences
-- -----------------------------------------------------------------------------
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  event_id uuid references public.events(id) on delete cascade,
  type text not null default 'info',
  title text not null,
  body text,
  metadata jsonb not null default '{}'::jsonb,
  read_at timestamptz,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.push_tokens (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  token text not null unique,
  platform public.device_platform not null,
  device_name text,
  last_seen_at timestamptz not null default timezone('utc', now()),
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  new_photos boolean not null default true,
  moderation_updates boolean not null default true,
  booking_updates boolean not null default true,
  event_invites boolean not null default true,
  push_enabled boolean not null default true,
  email_enabled boolean not null default true,
  updated_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 7. Full CRM: Service Packages, Inquiries, Quotes, Bookings & Payments
--    All monetary amounts stored as integer paise (bigint, currency = 'INR').
-- -----------------------------------------------------------------------------
create table public.service_packages (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  name text not null check (length(trim(name)) > 0),
  category text not null default 'Wedding',
  description text not null default '',
  base_price_paise bigint not null check (base_price_paise >= 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  deliverables jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.inquiries (
  id uuid primary key default gen_random_uuid(),
  client_user_id uuid references public.profiles(id) on delete set null,
  full_name text not null check (length(trim(full_name)) > 0),
  email text,
  phone text not null check (length(trim(phone)) >= 7),
  event_type text not null default 'Wedding',
  event_start_date date,
  event_end_date date,
  city text,
  guest_count_estimate integer check (guest_count_estimate is null or guest_count_estimate > 0),
  package_id uuid references public.service_packages(id) on delete set null,
  message text,
  source text not null default 'website',
  status public.inquiry_status not null default 'new',
  assigned_to uuid references public.profiles(id) on delete set null,
  internal_notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (event_end_date is null or event_start_date is null or event_end_date >= event_start_date)
);

create table public.quotes (
  id uuid primary key default gen_random_uuid(),
  quote_number text not null unique,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  client_user_id uuid references public.profiles(id) on delete set null,
  package_id uuid references public.service_packages(id) on delete set null,
  share_token text not null unique default encode(extensions.gen_random_bytes(24), 'hex'),
  status public.quote_status not null default 'draft',
  subtotal_paise bigint not null default 0 check (subtotal_paise >= 0),
  discount_paise bigint not null default 0 check (discount_paise >= 0),
  tax_paise bigint not null default 0 check (tax_paise >= 0),
  total_paise bigint not null default 0 check (total_paise >= 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  valid_until date,
  terms text,
  internal_notes text,
  created_by uuid references public.profiles(id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

create table public.quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references public.quotes(id) on delete cascade,
  title text not null check (length(trim(title)) > 0),
  description text,
  quantity integer not null default 1 check (quantity > 0),
  unit_price_paise bigint not null check (unit_price_paise >= 0),
  line_total_paise bigint generated always as (quantity * unit_price_paise) stored,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  booking_number text not null unique,
  quote_id uuid references public.quotes(id) on delete set null,
  inquiry_id uuid references public.inquiries(id) on delete set null,
  event_id uuid references public.events(id) on delete set null,
  client_user_id uuid references public.profiles(id) on delete set null,
  title text not null check (length(trim(title)) > 0),
  event_type text not null default 'Wedding',
  start_date date not null,
  end_date date not null,
  venue text,
  city text,
  status public.booking_status not null default 'tentative',
  total_amount_paise bigint not null default 0 check (total_amount_paise >= 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  internal_notes text,
  created_by uuid references public.profiles(id) on delete set null,
  deleted_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  check (end_date >= start_date)
);

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references public.bookings(id) on delete cascade,
  amount_paise bigint not null check (amount_paise > 0),
  currency text not null default 'INR' check (currency ~ '^[A-Z]{3}$'),
  payment_type public.payment_type not null default 'advance',
  method public.payment_method not null default 'upi',
  reference_number text,
  status public.payment_status not null default 'received',
  paid_at timestamptz,
  recorded_by uuid references public.profiles(id) on delete set null,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

-- -----------------------------------------------------------------------------
-- 8. Append-only Audit Logs
-- -----------------------------------------------------------------------------
create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_role text not null default 'system',
  action text not null,
  target_type text not null,
  target_id text not null,
  event_id uuid references public.events(id) on delete set null,
  summary text not null,
  before_data jsonb,
  after_data jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create trigger audit_logs_no_update
  before update on public.audit_logs
  for each row execute function private.prevent_audit_log_mutation();

create trigger audit_logs_no_delete
  before delete on public.audit_logs
  for each row execute function private.prevent_audit_log_mutation();

-- -----------------------------------------------------------------------------
-- Domain Triggers (lifecycle, ownership, privilege-escalation guards)
-- -----------------------------------------------------------------------------
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text;
  v_quota bigint;
begin
  select default_guest_quota_bytes into v_quota
  from public.studio_policies
  where id = 1;

  v_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
    split_part(coalesce(new.email, 'Guest'), '@', 1)
  );

  insert into public.profiles (id, full_name, email, phone, avatar_url, storage_quota_bytes)
  values (
    new.id,
    v_name,
    new.email,
    case when new.phone ~ '^\+[1-9][0-9]{6,14}$' then new.phone else null end,
    new.raw_user_meta_data ->> 'avatar_url',
    coalesce(v_quota, 2147483648)
  )
  on conflict (id) do nothing;

  insert into public.notification_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

create or replace function private.handle_new_event_owner()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.created_by is not null then
    insert into public.event_members (event_id, user_id, role, invited_by)
    values (new.id, new.created_by, 'event_admin', new.created_by)
    on conflict (event_id, user_id) do update
      set role = 'event_admin';
  end if;
  return new;
end;
$$;

create trigger on_event_created_add_owner
  after insert on public.events
  for each row execute function private.handle_new_event_owner();

-- Only studio_staff / studio_admin may set is_public or featured_order
create or replace function private.guard_event_public_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- Allow privileged SQL migrations / service_role / postgres context (no JWT uid)
  if (select auth.uid()) is null then
    return new;
  end if;

  if not (select private.is_studio_staff()) then
    if tg_op = 'INSERT' then
      new.is_public := false;
      new.featured_order := null;
    elsif tg_op = 'UPDATE' then
      if new.is_public is distinct from old.is_public
         or new.featured_order is distinct from old.featured_order then
        raise exception 'Only studio staff or admins can change public showcase settings'
          using errcode = '42501';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger events_guard_public_columns
  before insert or update on public.events
  for each row execute function private.guard_event_public_columns();

-- Force guest quarantine & prevent self-approval / quota bypass
create or replace function private.guard_media_moderation_columns()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_auto_approve_staff boolean;
begin
  -- Allow privileged SQL / service_role context
  if (select auth.uid()) is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    if (select private.is_studio_staff()) then
      select coalesce(auto_approve_staff, true) into v_auto_approve_staff
      from public.studio_policies where id = 1;

      if v_auto_approve_staff then
        new.moderation_status := 'approved';
        new.moderated_by := (select auth.uid());
        new.moderated_at := timezone('utc', now());
      end if;
    elsif (select private.is_event_admin(new.event_id)) then
      -- Event admins stay approved on their own uploads and count toward user quota
      new.counts_toward_user_quota := true;
    else
      -- Event guests are always quarantined & quota-counted
      new.moderation_status := 'pending';
      new.rejection_reason := null;
      new.moderated_by := null;
      new.moderated_at := null;
      new.counts_toward_user_quota := true;
    end if;
  elsif tg_op = 'UPDATE' then
    if not (select private.is_event_admin(old.event_id)) then
      if new.moderation_status is distinct from old.moderation_status
         or new.rejection_reason is distinct from old.rejection_reason
         or new.moderated_by is distinct from old.moderated_by
         or new.moderated_at is distinct from old.moderated_at
         or new.counts_toward_user_quota is distinct from old.counts_toward_user_quota then
        raise exception 'Only event admins or studio staff can moderate media or change quota flags'
          using errcode = '42501';
      end if;
    end if;
  end if;

  return new;
end;
$$;

create trigger media_guard_moderation_columns
  before insert or update on public.media
  for each row execute function private.guard_media_moderation_columns();

-- Keep quote subtotal/total in sync with quote_items
create or replace function private.recalc_quote_totals()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_quote_id uuid;
  v_subtotal bigint;
begin
  v_quote_id := coalesce(new.quote_id, old.quote_id);
  select coalesce(sum(line_total_paise), 0) into v_subtotal
  from public.quote_items
  where quote_id = v_quote_id;

  update public.quotes
  set subtotal_paise = v_subtotal,
      total_paise = greatest(0, v_subtotal - discount_paise + tax_paise),
      updated_at = timezone('utc', now())
  where id = v_quote_id;

  return coalesce(new, old);
end;
$$;

create trigger quote_items_recalc_totals
  after insert or update or delete on public.quote_items
  for each row execute function private.recalc_quote_totals();

-- updated_at triggers on mutable tables
create trigger studio_policies_set_updated_at before update on public.studio_policies for each row execute function private.set_updated_at();
create trigger profiles_set_updated_at before update on public.profiles for each row execute function private.set_updated_at();
create trigger studio_members_set_updated_at before update on public.studio_members for each row execute function private.set_updated_at();
create trigger events_set_updated_at before update on public.events for each row execute function private.set_updated_at();
create trigger event_folders_set_updated_at before update on public.event_folders for each row execute function private.set_updated_at();
create trigger event_members_set_updated_at before update on public.event_members for each row execute function private.set_updated_at();
create trigger media_set_updated_at before update on public.media for each row execute function private.set_updated_at();
create trigger push_tokens_set_updated_at before update on public.push_tokens for each row execute function private.set_updated_at();
create trigger notification_preferences_set_updated_at before update on public.notification_preferences for each row execute function private.set_updated_at();
create trigger service_packages_set_updated_at before update on public.service_packages for each row execute function private.set_updated_at();
create trigger inquiries_set_updated_at before update on public.inquiries for each row execute function private.set_updated_at();
create trigger quotes_set_updated_at before update on public.quotes for each row execute function private.set_updated_at();
create trigger bookings_set_updated_at before update on public.bookings for each row execute function private.set_updated_at();
create trigger payments_set_updated_at before update on public.payments for each row execute function private.set_updated_at();

-- -----------------------------------------------------------------------------
-- 9. Safe Public / Authenticated RPCs
-- -----------------------------------------------------------------------------
create or replace function public.join_event_by_code(p_code text)
returns public.events
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_event public.events;
begin
  if v_uid is null then
    raise exception 'Authentication required to join an event' using errcode = '28000';
  end if;

  select * into v_event
  from public.events
  where upper(event_code) = upper(trim(p_code))
    and deleted_at is null
  limit 1;

  if not found then
    return null;
  end if;

  insert into public.event_members (event_id, user_id, role)
  values (v_event.id, v_uid, 'event_guest')
  on conflict (event_id, user_id) do nothing;

  return v_event;
end;
$$;

create or replace function public.accept_event_invite(p_token text)
returns public.events
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
  v_invite public.event_invites;
  v_event public.events;
begin
  if v_uid is null then
    raise exception 'Authentication required to accept an invite' using errcode = '28000';
  end if;

  select * into v_invite
  from public.event_invites
  where token = trim(p_token)
    and revoked_at is null
    and (expires_at is null or expires_at > timezone('utc', now()))
    and (max_uses is null or uses_count < max_uses)
  for update;

  if not found then
    raise exception 'Invite link is invalid or expired' using errcode = 'P0002';
  end if;

  select * into v_event
  from public.events
  where id = v_invite.event_id
    and deleted_at is null;

  if not found then
    raise exception 'Event no longer exists' using errcode = 'P0002';
  end if;

  insert into public.event_members (event_id, user_id, role, invited_by)
  values (v_invite.event_id, v_uid, v_invite.grant_role, v_invite.created_by)
  on conflict (event_id, user_id) do update
    set role = case
      when public.event_members.role = 'event_admin' or excluded.role = 'event_admin'
        then 'event_admin'::public.event_role
      else 'event_guest'::public.event_role
    end;

  update public.event_invites
  set uses_count = uses_count + 1
  where id = v_invite.id;

  return v_event;
end;
$$;

create or replace function public.get_quote_by_share_token(p_token text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_quote jsonb;
begin
  select jsonb_build_object(
    'quote', jsonb_build_object(
      'id', q.id,
      'quote_number', q.quote_number,
      'status', q.status,
      'subtotal_paise', q.subtotal_paise,
      'discount_paise', q.discount_paise,
      'tax_paise', q.tax_paise,
      'total_paise', q.total_paise,
      'currency', q.currency,
      'valid_until', q.valid_until,
      'terms', q.terms,
      'created_at', q.created_at
    ),
    'items', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', qi.id,
          'title', qi.title,
          'description', qi.description,
          'quantity', qi.quantity,
          'unit_price_paise', qi.unit_price_paise,
          'line_total_paise', qi.line_total_paise,
          'sort_order', qi.sort_order
        ) order by qi.sort_order asc, qi.created_at asc
      )
      from public.quote_items qi
      where qi.quote_id = q.id
    ), '[]'::jsonb)
  ) into v_quote
  from public.quotes q
  where q.share_token = trim(p_token)
    and q.deleted_at is null
    and q.status <> 'draft';

  return v_quote;
end;
$$;

create or replace function public.get_user_storage_usage(p_user_id uuid)
returns bigint
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid uuid := (select auth.uid());
begin
  if v_uid is null then
    raise exception 'Authentication required' using errcode = '28000';
  end if;

  if v_uid <> p_user_id and not (select private.is_studio_staff()) then
    raise exception 'Not authorised to inspect storage usage for another user' using errcode = '42501';
  end if;

  return coalesce((
    select sum(m.size_bytes)::bigint
    from public.media m
    where m.uploaded_by = p_user_id
      and m.counts_toward_user_quota = true
      and m.deleted_at is null
  ), 0);
end;
$$;

-- Restrict RPC execute privileges explicitly
revoke all on function public.join_event_by_code(text) from public;
grant execute on function public.join_event_by_code(text) to authenticated;

revoke all on function public.accept_event_invite(text) from public;
grant execute on function public.accept_event_invite(text) to authenticated;

revoke all on function public.get_quote_by_share_token(text) from public;
grant execute on function public.get_quote_by_share_token(text) to anon, authenticated;

revoke all on function public.get_user_storage_usage(uuid) from public;
grant execute on function public.get_user_storage_usage(uuid) to authenticated;
