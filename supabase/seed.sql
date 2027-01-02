-- =============================================================================
-- Purusharth Studio — Clean Initial Seed (No mock events/guests/photos)
-- =============================================================================
-- Seeds only the singleton studio policy and real service package catalog.
-- Create studio_admin users via Supabase Auth, then insert into studio_members.

insert into public.studio_policies (
  id,
  default_guest_quota_bytes,
  enforce_upload_limits,
  auto_approve_staff,
  auto_flag_blurry,
  quarantine_retention_days,
  event_archive_after_months,
  default_download_quality
) values (
  1,
  2147483648,
  false,
  true,
  true,
  30,
  12,
  'original'
)
on conflict (id) do nothing;

insert into public.service_packages (
  slug,
  name,
  category,
  description,
  base_price_paise,
  currency,
  deliverables,
  is_active,
  sort_order
) values
  (
    'wedding-signature',
    'Signature Wedding Coverage',
    'Wedding',
    'Full multi-day Gujarati wedding photography, candid storytelling, and 4K highlight film.',
    18500000,
    'INR',
    '["Candid & traditional photography","4K cinematic highlight film","Drone aerial coverage","Private online event gallery"]'::jsonb,
    true,
    1
  ),
  (
    'engagement-story',
    'Engagement & Ring Ceremony',
    'Engagement',
    'Full ceremony coverage with couple portraits, candid family frames, and teaser film.',
    5500000,
    'INR',
    '["Candid & portrait photography","Full ceremony coverage","Highlight reel","Private online event gallery"]'::jsonb,
    true,
    2
  ),
  (
    'kanku-pagla-ritual',
    'Kanku Pagla & Rituals',
    'Kanku Pagla',
    'Warm editorial coverage for traditional Gujarati griha pravesh and family rituals.',
    3500000,
    'INR',
    '["Editorial ritual coverage","Family portraits","Edited web & full-res gallery"]'::jsonb,
    true,
    3
  ),
  (
    'family-milestone',
    'Baby Shower & Panchmasi',
    'Baby Shower',
    'Natural candid photography celebrating maternity, Panchmasi, and family milestones.',
    2800000,
    'INR',
    '["Candid event photography","Family portraits","Private online event gallery"]'::jsonb,
    true,
    4
  )
on conflict (slug) do nothing;
