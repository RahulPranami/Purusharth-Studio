-- =============================================================================
-- Purusharth Studio — v1 Row Level Security Policies & Hot Indexes
-- =============================================================================
-- Conventions:
--   - RLS enabled on EVERY table in public schema.
--   - Every policy uses explicit TO anon / TO authenticated role scoping (no auth.role()).
--   - Every auth.uid() call is wrapped in (select auth.uid()) for initPlan caching.
--   - Every UPDATE policy has both USING and WITH CHECK.
-- =============================================================================

-- Enable RLS on all 19 tables (18 domain + studio_policies)
alter table public.studio_policies enable row level security;
alter table public.profiles enable row level security;
alter table public.studio_members enable row level security;
alter table public.events enable row level security;
alter table public.event_folders enable row level security;
alter table public.event_members enable row level security;
alter table public.event_invites enable row level security;
alter table public.media enable row level security;
alter table public.favourites enable row level security;
alter table public.notifications enable row level security;
alter table public.push_tokens enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.service_packages enable row level security;
alter table public.inquiries enable row level security;
alter table public.quotes enable row level security;
alter table public.quote_items enable row level security;
alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.audit_logs enable row level security;

-- -----------------------------------------------------------------------------
-- studio_policies
-- -----------------------------------------------------------------------------
create policy "studio_policies_select_authenticated"
  on public.studio_policies for select
  to authenticated
  using (true);

create policy "studio_policies_update_admin"
  on public.studio_policies for update
  to authenticated
  using ((select private.is_studio_admin()))
  with check ((select private.is_studio_admin()));

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
create policy "profiles_select_own_or_staff"
  on public.profiles for select
  to authenticated
  using (
    id = (select auth.uid())
    or (select private.is_studio_staff())
  );

create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check (id = (select auth.uid()));

create policy "profiles_update_own_or_admin"
  on public.profiles for update
  to authenticated
  using (
    id = (select auth.uid())
    or (select private.is_studio_admin())
  )
  with check (
    id = (select auth.uid())
    or (select private.is_studio_admin())
  );

-- -----------------------------------------------------------------------------
-- studio_members
-- -----------------------------------------------------------------------------
create policy "studio_members_select_own_or_staff"
  on public.studio_members for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_studio_staff())
  );

create policy "studio_members_manage_admin"
  on public.studio_members for all
  to authenticated
  using ((select private.is_studio_admin()))
  with check ((select private.is_studio_admin()));

-- -----------------------------------------------------------------------------
-- events
-- -----------------------------------------------------------------------------
create policy "events_select_public"
  on public.events for select
  to anon
  using (is_public = true and deleted_at is null);

create policy "events_select_authenticated"
  on public.events for select
  to authenticated
  using (
    deleted_at is null
    and (
      is_public = true
      or created_by = (select auth.uid())
      or (select private.is_studio_staff())
      or (select private.is_event_member(id))
    )
  );

create policy "events_insert_authenticated"
  on public.events for insert
  to authenticated
  with check (created_by = (select auth.uid()));

create policy "events_update_event_admin_or_staff"
  on public.events for update
  to authenticated
  using (
    deleted_at is null
    and (select private.is_event_admin(id))
  )
  with check ((select private.is_event_admin(id)));

create policy "events_delete_studio_admin"
  on public.events for delete
  to authenticated
  using ((select private.is_studio_admin()));

-- -----------------------------------------------------------------------------
-- event_folders
-- -----------------------------------------------------------------------------
create policy "event_folders_select_public"
  on public.event_folders for select
  to anon
  using (
    deleted_at is null
    and exists (
      select 1 from public.events e
      where e.id = event_folders.event_id
        and e.is_public = true
        and e.deleted_at is null
    )
  );

create policy "event_folders_select_authenticated"
  on public.event_folders for select
  to authenticated
  using (
    deleted_at is null
    and (select private.can_view_event(event_id))
  );

create policy "event_folders_insert_event_admin"
  on public.event_folders for insert
  to authenticated
  with check ((select private.is_event_admin(event_id)));

create policy "event_folders_update_event_admin"
  on public.event_folders for update
  to authenticated
  using ((select private.is_event_admin(event_id)))
  with check ((select private.is_event_admin(event_id)));

create policy "event_folders_delete_event_admin"
  on public.event_folders for delete
  to authenticated
  using ((select private.is_event_admin(event_id)));

-- -----------------------------------------------------------------------------
-- event_members (per-event role: event_admin | event_guest)
-- -----------------------------------------------------------------------------
create policy "event_members_select_member_or_staff"
  on public.event_members for select
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_event_admin(event_id))
  );

create policy "event_members_insert_event_admin"
  on public.event_members for insert
  to authenticated
  with check ((select private.is_event_admin(event_id)));

create policy "event_members_update_event_admin"
  on public.event_members for update
  to authenticated
  using ((select private.is_event_admin(event_id)))
  with check ((select private.is_event_admin(event_id)));

create policy "event_members_delete_self_or_event_admin"
  on public.event_members for delete
  to authenticated
  using (
    user_id = (select auth.uid())
    or (select private.is_event_admin(event_id))
  );

-- -----------------------------------------------------------------------------
-- event_invites
-- -----------------------------------------------------------------------------
create policy "event_invites_select_event_admin"
  on public.event_invites for select
  to authenticated
  using ((select private.is_event_admin(event_id)));

create policy "event_invites_insert_event_admin"
  on public.event_invites for insert
  to authenticated
  with check ((select private.is_event_admin(event_id)));

create policy "event_invites_update_event_admin"
  on public.event_invites for update
  to authenticated
  using ((select private.is_event_admin(event_id)))
  with check ((select private.is_event_admin(event_id)));

create policy "event_invites_delete_event_admin"
  on public.event_invites for delete
  to authenticated
  using ((select private.is_event_admin(event_id)));

-- -----------------------------------------------------------------------------
-- media (quarantine: pending only visible to uploader, event_admin, studio staff/admin)
-- -----------------------------------------------------------------------------
create policy "media_select_public_approved"
  on public.media for select
  to anon
  using (
    deleted_at is null
    and moderation_status = 'approved'
    and exists (
      select 1 from public.events e
      where e.id = media.event_id
        and e.is_public = true
        and e.deleted_at is null
    )
  );

create policy "media_select_authenticated"
  on public.media for select
  to authenticated
  using (
    deleted_at is null
    and (select private.can_view_event(event_id))
    and (
      moderation_status = 'approved'
      or uploaded_by = (select auth.uid())
      or (select private.is_event_admin(event_id))
    )
  );

create policy "media_insert_member_or_staff"
  on public.media for insert
  to authenticated
  with check (
    uploaded_by = (select auth.uid())
    and (
      (select private.is_event_admin(event_id))
      or (
        (select private.is_event_member(event_id))
        and exists (
          select 1 from public.events e
          where e.id = media.event_id
            and e.allow_guest_uploads = true
            and e.deleted_at is null
        )
      )
    )
  );

create policy "media_update_owner_or_moderator"
  on public.media for update
  to authenticated
  using (
    deleted_at is null
    and (
      uploaded_by = (select auth.uid())
      or (select private.is_event_admin(event_id))
    )
  )
  with check (
    uploaded_by = (select auth.uid())
    or (select private.is_event_admin(event_id))
  );

create policy "media_delete_owner_or_moderator"
  on public.media for delete
  to authenticated
  using (
    uploaded_by = (select auth.uid())
    or (select private.is_event_admin(event_id))
  );

-- -----------------------------------------------------------------------------
-- favourites
-- -----------------------------------------------------------------------------
create policy "favourites_select_own"
  on public.favourites for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "favourites_insert_own"
  on public.favourites for insert
  to authenticated
  with check (
    user_id = (select auth.uid())
    and (select private.can_view_event(event_id))
  );

create policy "favourites_delete_own"
  on public.favourites for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- notifications, push_tokens, notification_preferences
-- -----------------------------------------------------------------------------
create policy "notifications_select_own"
  on public.notifications for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "notifications_update_own"
  on public.notifications for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "notifications_insert_staff"
  on public.notifications for insert
  to authenticated
  with check ((select private.is_studio_staff()));

create policy "push_tokens_manage_own"
  on public.push_tokens for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "notification_preferences_manage_own"
  on public.notification_preferences for all
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- Full CRM: service_packages, inquiries, quotes, quote_items, bookings, payments
-- -----------------------------------------------------------------------------
create policy "service_packages_select_active_anon"
  on public.service_packages for select
  to anon
  using (is_active = true);

create policy "service_packages_select_auth"
  on public.service_packages for select
  to authenticated
  using (is_active = true or (select private.is_studio_staff()));

create policy "service_packages_manage_admin"
  on public.service_packages for all
  to authenticated
  using ((select private.is_studio_admin()))
  with check ((select private.is_studio_admin()));

-- Inquiries: public submission allowed; Studio reads/updates; client reads own
create policy "inquiries_insert_anon"
  on public.inquiries for insert
  to anon
  with check (client_user_id is null and status = 'new');

create policy "inquiries_insert_authenticated"
  on public.inquiries for insert
  to authenticated
  with check (
    (client_user_id is null or client_user_id = (select auth.uid()))
    and status = 'new'
  );

create policy "inquiries_select_own_or_staff"
  on public.inquiries for select
  to authenticated
  using (
    client_user_id = (select auth.uid())
    or (select private.is_studio_staff())
  );

create policy "inquiries_update_staff"
  on public.inquiries for update
  to authenticated
  using ((select private.is_studio_staff()))
  with check ((select private.is_studio_staff()));

create policy "inquiries_delete_admin"
  on public.inquiries for delete
  to authenticated
  using ((select private.is_studio_admin()));

-- Quotes & Quote Items: Studio manages; client reads own (non-draft)
-- Unauthenticated share links go strictly through public.get_quote_by_share_token().
create policy "quotes_select_client_or_staff"
  on public.quotes for select
  to authenticated
  using (
    deleted_at is null
    and (
      (select private.is_studio_staff())
      or (client_user_id = (select auth.uid()) and status <> 'draft')
    )
  );

create policy "quotes_insert_staff"
  on public.quotes for insert
  to authenticated
  with check ((select private.is_studio_staff()));

create policy "quotes_update_staff"
  on public.quotes for update
  to authenticated
  using ((select private.is_studio_staff()))
  with check ((select private.is_studio_staff()));

create policy "quotes_delete_admin"
  on public.quotes for delete
  to authenticated
  using ((select private.is_studio_admin()));

create policy "quote_items_select_client_or_staff"
  on public.quote_items for select
  to authenticated
  using (
    exists (
      select 1 from public.quotes q
      where q.id = quote_items.quote_id
        and q.deleted_at is null
        and (
          (select private.is_studio_staff())
          or (q.client_user_id = (select auth.uid()) and q.status <> 'draft')
        )
    )
  );

create policy "quote_items_manage_staff"
  on public.quote_items for all
  to authenticated
  using ((select private.is_studio_staff()))
  with check ((select private.is_studio_staff()));

-- Bookings & Payments: Studio manages; client reads own
create policy "bookings_select_client_or_staff"
  on public.bookings for select
  to authenticated
  using (
    deleted_at is null
    and (
      (select private.is_studio_staff())
      or client_user_id = (select auth.uid())
    )
  );

create policy "bookings_insert_staff"
  on public.bookings for insert
  to authenticated
  with check ((select private.is_studio_staff()));

create policy "bookings_update_staff"
  on public.bookings for update
  to authenticated
  using ((select private.is_studio_staff()))
  with check ((select private.is_studio_staff()));

create policy "bookings_delete_admin"
  on public.bookings for delete
  to authenticated
  using ((select private.is_studio_admin()));

create policy "payments_select_client_or_staff"
  on public.payments for select
  to authenticated
  using (
    (select private.is_studio_staff())
    or exists (
      select 1 from public.bookings b
      where b.id = payments.booking_id
        and b.deleted_at is null
        and b.client_user_id = (select auth.uid())
    )
  );

create policy "payments_manage_staff"
  on public.payments for all
  to authenticated
  using ((select private.is_studio_staff()))
  with check ((select private.is_studio_staff()));

-- -----------------------------------------------------------------------------
-- audit_logs (append-only; UPDATE/DELETE also blocked by trigger)
-- -----------------------------------------------------------------------------
create policy "audit_logs_select_staff_or_event_admin"
  on public.audit_logs for select
  to authenticated
  using (
    (select private.is_studio_staff())
    or (event_id is not null and (select private.is_event_admin(event_id)))
  );

create policy "audit_logs_insert_authenticated"
  on public.audit_logs for insert
  to authenticated
  with check (actor_id = (select auth.uid()));

-- -----------------------------------------------------------------------------
-- Hot Indexes (FKs + Partial Queue / Showcase Indexes)
-- -----------------------------------------------------------------------------
create index events_public_featured_idx
  on public.events (featured_order nulls last, event_date desc)
  where is_public = true and deleted_at is null;

create index events_created_by_idx
  on public.events (created_by)
  where deleted_at is null;

create index event_folders_event_sort_idx
  on public.event_folders (event_id, sort_order)
  where deleted_at is null;

create index event_members_user_idx
  on public.event_members (user_id, role);

create index event_invites_event_idx
  on public.event_invites (event_id)
  where revoked_at is null;

create index media_event_approved_idx
  on public.media (event_id, sort_order, created_at desc)
  where deleted_at is null and moderation_status = 'approved';

create index media_event_pending_idx
  on public.media (event_id, created_at asc)
  where deleted_at is null and moderation_status = 'pending';

create index media_folder_idx
  on public.media (folder_id)
  where deleted_at is null and folder_id is not null;

create index media_uploaded_by_quota_idx
  on public.media (uploaded_by)
  where deleted_at is null and counts_toward_user_quota = true;

create index media_purge_after_idx
  on public.media (purge_after)
  where purge_after is not null and deleted_at is null;

create index favourites_event_user_idx
  on public.favourites (event_id, user_id);

create index notifications_user_unread_idx
  on public.notifications (user_id, created_at desc)
  where read_at is null;

create index push_tokens_user_idx
  on public.push_tokens (user_id);

create index service_packages_active_sort_idx
  on public.service_packages (sort_order asc)
  where is_active = true;

create index inquiries_status_created_idx
  on public.inquiries (status, created_at desc);

create index inquiries_client_user_idx
  on public.inquiries (client_user_id)
  where client_user_id is not null;

create index quotes_status_idx
  on public.quotes (status, created_at desc)
  where deleted_at is null;

create index quotes_client_user_idx
  on public.quotes (client_user_id)
  where client_user_id is not null and deleted_at is null;

create index quote_items_quote_sort_idx
  on public.quote_items (quote_id, sort_order asc);

create index bookings_dates_status_idx
  on public.bookings (start_date, end_date, status)
  where deleted_at is null;

create index bookings_client_user_idx
  on public.bookings (client_user_id)
  where client_user_id is not null and deleted_at is null;

create index bookings_event_idx
  on public.bookings (event_id)
  where event_id is not null;

create index payments_booking_idx
  on public.payments (booking_id, paid_at desc);

create index audit_logs_created_idx
  on public.audit_logs (created_at desc);

create index audit_logs_event_idx
  on public.audit_logs (event_id, created_at desc)
  where event_id is not null;
