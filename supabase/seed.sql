-- Purusharth Studio — Idempotent Local Seed Data
-- Run after applying migrations. Uses synthetic Clerk-style user IDs for local testing only.

insert into public.studio_policies (
  id, default_guest_quota_bytes, default_full_quota_bytes, enforce_upload_limits,
  require_guest_approval, require_full_approval, auto_approve_staff, auto_flag_blurry,
  quarantine_retention_days, event_archive_after_months, default_download_quality
)
values (
  1, 2147483648, 5368709120, false,
  true, true, true, true,
  30, 12, 'original'
)
on conflict (id) do nothing;

insert into public.profiles (id, full_name, email, studio_role, staff_auto_approve, font_theme)
values
  ('user_seed_owner_dhaval', 'Dhaval Kakadiya', 'dhaval@purusharth.studio', 'owner_admin', true, 'quiet-luxury'),
  ('user_seed_staff_rohan', 'Rohan Mehta', 'rohan@purusharth.studio', 'staff', true, 'quiet-luxury'),
  ('user_seed_client_maitri', 'Maitri Pancholi', 'maitri@example.com', null, false, 'quiet-luxury'),
  ('user_seed_client_haresh', 'Haresh Patel', 'haresh@example.com', null, false, 'romantic-warm'),
  ('user_seed_client_jisha', 'Jisha Shah', 'jisha@example.com', null, false, 'modern-studio')
on conflict (id) do nothing;

insert into public.events (
  id, slug, title, event_date, category, invite_code, access_mode, status, nas_relative_path, created_by
)
values
  ('11111111-1111-4111-8111-111111111111', 'vidhi-raj', 'Vidhi & Raj', '2025-12-10', 'Wedding', 'OXSUB0', 'guest_selfie', 'live', 'Events/Vidhi-Raj', 'user_seed_owner_dhaval'),
  ('22222222-2222-4222-8222-222222222222', 'parth-prashansha', 'Parth & Prashansha', '2025-12-02', 'Engagement', 'PRTH25', 'full_access', 'indexing', 'Events/Parth-Prashansha', 'user_seed_owner_dhaval'),
  ('33333333-3333-4333-8333-333333333333', 'kanku-pagla-patel', 'Kanku Pagla — Patel Family', '2025-11-18', 'Kanku Pagla', 'KNKP18', 'guest_selfie', 'delivered', 'Events/Kanku-Pagla-Patel', 'user_seed_owner_dhaval')
on conflict (slug) do nothing;

insert into public.event_folders (event_id, name, sort_order, is_public_highlight)
values
  ('11111111-1111-4111-8111-111111111111', 'Highlights', 1, true),
  ('11111111-1111-4111-8111-111111111111', 'Wedding', 2, false),
  ('11111111-1111-4111-8111-111111111111', 'Engagement', 3, false),
  ('11111111-1111-4111-8111-111111111111', 'Kanku Pagla', 4, false),
  ('22222222-2222-4222-8222-222222222222', 'Highlights', 1, true),
  ('22222222-2222-4222-8222-222222222222', 'Engagement', 2, false),
  ('33333333-3333-4333-8333-333333333333', 'Highlights', 1, true)
on conflict (event_id, name) do nothing;

insert into public.event_members (event_id, user_id, role)
values
  ('11111111-1111-4111-8111-111111111111', 'user_seed_staff_rohan', 'staff'),
  ('11111111-1111-4111-8111-111111111111', 'user_seed_client_maitri', 'admin'),
  ('11111111-1111-4111-8111-111111111111', 'user_seed_client_haresh', 'full'),
  ('11111111-1111-4111-8111-111111111111', 'user_seed_client_jisha', 'guest'),
  ('22222222-2222-4222-8222-222222222222', 'user_seed_staff_rohan', 'staff'),
  ('22222222-2222-4222-8222-222222222222', 'user_seed_client_maitri', 'full')
on conflict (event_id, user_id) do nothing;
