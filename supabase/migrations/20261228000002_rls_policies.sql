-- Purusharth Studio — Row-Level Security (RLS) Policies
-- Uses Clerk Third-Party Auth JWT claim: public.current_clerk_user_id() = auth.jwt() ->> 'sub'
-- Service role (backend webhooks + Studio PC InsightFace/NAS worker) bypasses RLS automatically.

-- ---------------------------------------------------------------------------
-- 1. Security-definer helper predicates (avoid RLS recursion)
-- ---------------------------------------------------------------------------
create or replace function public.is_owner_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = public.current_clerk_user_id()
      and studio_role = 'owner_admin'
      and status = 'active'
  );
$$;

create or replace function public.is_studio_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = public.current_clerk_user_id()
      and studio_role in ('owner_admin', 'staff')
      and status = 'active'
  );
$$;

create or replace function public.event_member_role(p_event_id uuid)
returns public.event_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.event_members
  where event_id = p_event_id
    and user_id = public.current_clerk_user_id()
  limit 1;
$$;

create or replace function public.can_moderate_event(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select public.is_owner_admin()
    or exists (
      select 1 from public.event_members
      where event_id = p_event_id
        and user_id = public.current_clerk_user_id()
        and role in ('staff', 'admin')
    );
$$;

create or replace function public.can_view_approved_photo(p_photo_id uuid, p_event_id uuid, p_folder_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select
    public.is_owner_admin()
    or exists (
      select 1 from public.event_members m
      where m.event_id = p_event_id
        and m.user_id = public.current_clerk_user_id()
        and (
          m.role in ('staff', 'admin', 'full')
          or (
            m.role = 'guest'
            and (
              exists (
                select 1 from public.event_folders f
                where f.id = p_folder_id and f.is_public_highlight = true
              )
              or exists (
                select 1 from public.face_matches fm
                join public.face_profiles fp on fp.id = fm.face_profile_id
                where fm.photo_id = p_photo_id
                  and fp.owner_user_id = public.current_clerk_user_id()
              )
            )
          )
        )
    );
$$;

-- ---------------------------------------------------------------------------
-- 2. Enable RLS on ALL public tables
-- ---------------------------------------------------------------------------
alter table public.studio_policies enable row level security;
alter table public.profiles enable row level security;
alter table public.events enable row level security;
alter table public.event_folders enable row level security;
alter table public.event_members enable row level security;
alter table public.photos enable row level security;
alter table public.favourites enable row level security;
alter table public.face_profiles enable row level security;
alter table public.face_detections enable row level security;
alter table public.face_matches enable row level security;
alter table public.notifications enable row level security;
alter table public.background_jobs enable row level security;
alter table public.audit_logs enable row level security;

-- ---------------------------------------------------------------------------
-- 3. Policies
-- ---------------------------------------------------------------------------
-- studio_policies: authenticated users can read non-sensitive policy toggles; only owner_admin updates
create policy "studio_policies_read" on public.studio_policies
  for select to authenticated using (true);
create policy "studio_policies_owner_update" on public.studio_policies
  for update to authenticated using (public.is_owner_admin()) with check (public.is_owner_admin());

-- profiles: self read/update safe fields; owner_admin reads/manages all
create policy "profiles_select_self_or_staff" on public.profiles
  for select to authenticated
  using (id = public.current_clerk_user_id() or public.is_studio_staff());
create policy "profiles_insert_self" on public.profiles
  for insert to authenticated
  with check (id = public.current_clerk_user_id() and studio_role is null);
create policy "profiles_update_self_or_owner" on public.profiles
  for update to authenticated
  using (id = public.current_clerk_user_id() or public.is_owner_admin())
  with check (
    public.is_owner_admin()
    or (
      id = public.current_clerk_user_id()
      and studio_role is not distinct from (select p.studio_role from public.profiles p where p.id = public.current_clerk_user_id())
      and storage_quota_bytes is not distinct from (select p.storage_quota_bytes from public.profiles p where p.id = public.current_clerk_user_id())
      and staff_auto_approve is not distinct from (select p.staff_auto_approve from public.profiles p where p.id = public.current_clerk_user_id())
      and status is not distinct from (select p.status from public.profiles p where p.id = public.current_clerk_user_id())
    )
  );

-- events: members & owner_admin can read; owner_admin creates/deletes; owner_admin or assigned staff updates
create policy "events_select" on public.events
  for select to authenticated
  using (public.is_owner_admin() or public.event_member_role(id) is not null);
create policy "events_insert_owner" on public.events
  for insert to authenticated with check (public.is_owner_admin());
create policy "events_update_mod" on public.events
  for update to authenticated using (public.can_moderate_event(id)) with check (public.can_moderate_event(id));
create policy "events_delete_owner" on public.events
  for delete to authenticated using (public.is_owner_admin());

-- event_folders
create policy "folders_select" on public.event_folders
  for select to authenticated
  using (public.is_owner_admin() or public.event_member_role(event_id) is not null);
create policy "folders_manage_mod" on public.event_folders
  for all to authenticated
  using (public.can_moderate_event(event_id)) with check (public.can_moderate_event(event_id));

-- event_members
create policy "members_select" on public.event_members
  for select to authenticated
  using (
    user_id = public.current_clerk_user_id()
    or public.can_moderate_event(event_id)
  );
create policy "members_insert_mod" on public.event_members
  for insert to authenticated
  with check (public.can_moderate_event(event_id));
create policy "members_update_mod" on public.event_members
  for update to authenticated
  using (public.can_moderate_event(event_id)) with check (public.can_moderate_event(event_id));
create policy "members_delete_self_or_mod" on public.event_members
  for delete to authenticated
  using (user_id = public.current_clerk_user_id() or public.can_moderate_event(event_id));

-- photos: STRICT QUARANTINE — guests NEVER see pending/rejected photos (except their own uploads if desired via own filter)
create policy "photos_select_approved_or_mod" on public.photos
  for select to authenticated
  using (
    public.can_moderate_event(event_id)
    or uploaded_by = public.current_clerk_user_id()
    or (
      moderation_status = 'approved'
      and public.can_view_approved_photo(id, event_id, folder_id)
    )
  );
-- Client/guest uploads MUST go through trusted backend route (forces 'pending' + quota check),
-- or satisfy moderation_status = 'pending' directly.
create policy "photos_insert_quarantine" on public.photos
  for insert to authenticated
  with check (
    uploaded_by = public.current_clerk_user_id()
    and (
      public.is_studio_staff()
      or (moderation_status = 'pending' and ai_status = 'waiting' and counts_toward_user_quota = true)
    )
  );
create policy "photos_update_mod" on public.photos
  for update to authenticated
  using (public.can_moderate_event(event_id)) with check (public.can_moderate_event(event_id));
create policy "photos_delete_owner_only" on public.photos
  for delete to authenticated
  using (public.is_owner_admin());

-- favourites: user manages own favourites only
create policy "favourites_own" on public.favourites
  for all to authenticated
  using (user_id = public.current_clerk_user_id())
  with check (user_id = public.current_clerk_user_id());

-- face_profiles: owner manages own + family face profiles
create policy "face_profiles_own" on public.face_profiles
  for all to authenticated
  using (owner_user_id = public.current_clerk_user_id() or public.is_owner_admin())
  with check (owner_user_id = public.current_clerk_user_id() or public.is_owner_admin());

-- face_detections: backend/worker only (service_role)
create policy "face_detections_owner_read" on public.face_detections
  for select to authenticated using (public.is_owner_admin());

-- face_matches: owner reads matches for their own face_profiles
create policy "face_matches_select_own" on public.face_matches
  for select to authenticated
  using (
    public.is_owner_admin()
    or exists (
      select 1 from public.face_profiles fp
      where fp.id = face_profile_id and fp.owner_user_id = public.current_clerk_user_id()
    )
  );

-- notifications: user reads & marks own as read
create policy "notifications_own" on public.notifications
  for select to authenticated using (user_id = public.current_clerk_user_id());
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = public.current_clerk_user_id())
  with check (user_id = public.current_clerk_user_id());

-- background_jobs: owner_admin read-only visibility; worker writes via service_role
create policy "jobs_owner_read" on public.background_jobs
  for select to authenticated using (public.is_owner_admin());

-- audit_logs: append-only (no update/delete policies + trigger guard); owner_admin reads
create policy "audit_logs_owner_read" on public.audit_logs
  for select to authenticated using (public.is_owner_admin());
create policy "audit_logs_insert_auth" on public.audit_logs
  for insert to authenticated
  with check (actor_id = public.current_clerk_user_id());
