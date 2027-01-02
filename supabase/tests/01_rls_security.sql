-- =============================================================================
-- Purusharth Studio — pgTAP Security & Invariant Tests
-- Run with: supabase test db (requires Docker + supabase start)
-- =============================================================================
begin;
select plan(12);

-- Fixture users (created inside transaction, rolled back at end)
insert into auth.users (id, email, raw_user_meta_data)
values
  ('00000000-0000-4000-8000-000000000001', 'studio-admin@test.local', '{"full_name":"Studio Admin"}'),
  ('00000000-0000-4000-8000-000000000002', 'alice@test.local', '{"full_name":"Alice EventAdmin"}'),
  ('00000000-0000-4000-8000-000000000003', 'bob@test.local', '{"full_name":"Bob Guest"}');

insert into public.studio_members (user_id, role)
values ('00000000-0000-4000-8000-000000000001', 'studio_admin');

-- 1. Profile auto-created on auth.users insert
select is(
  (select count(*)::int from public.profiles where id in (
    '00000000-0000-4000-8000-000000000001',
    '00000000-0000-4000-8000-000000000002',
    '00000000-0000-4000-8000-000000000003'
  )),
  3,
  'profiles auto-created by auth.users trigger'
);

-- 2. Alice creates Event A -> automatically becomes event_admin on Event A
set local role authenticated;
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}';

insert into public.events (id, slug, event_code, title, created_by, is_public)
values ('10000000-0000-4000-8000-00000000000a', 'alice-wedding', 'ALICE1', 'Alice Wedding', '00000000-0000-4000-8000-000000000002', true);

-- 3. Non-studio user cannot create an event as is_public = true (guard coerces to false)
select is(
  (select is_public from public.events where id = '10000000-0000-4000-8000-00000000000a'),
  false,
  'guard_event_public_columns forces is_public = false for non-studio event creator'
);

-- 4. Alice is automatically event_admin on Event A
select is(
  (select role::text from public.event_members where event_id = '10000000-0000-4000-8000-00000000000a' and user_id = '00000000-0000-4000-8000-000000000002'),
  'event_admin',
  'event creator automatically becomes event_admin'
);

-- 5. Alice cannot flip is_public = true on UPDATE
select throws_ok(
  $$update public.events set is_public = true where id = '10000000-0000-4000-8000-00000000000a'$$,
  '42501',
  null,
  'non-studio event_admin cannot set is_public = true'
);

-- Bob joins Event A via code -> event_guest
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000003","role":"authenticated"}';
select is(
  (select id from public.join_event_by_code('alice1')),
  '10000000-0000-4000-8000-00000000000a'::uuid,
  'join_event_by_code is case-insensitive and returns event'
);

-- 6. Bob uploads media attempting self-approval & quota bypass -> forced pending + quota=true
insert into public.media (id, event_id, media_type, object_key, size_bytes, uploaded_by, moderation_status, counts_toward_user_quota)
values ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-00000000000a', 'photo', 'events/a/bob.jpg', 5000000, '00000000-0000-4000-8000-000000000003', 'approved', false);

select is(
  (select moderation_status::text || ':' || counts_toward_user_quota::text from public.media where id = '20000000-0000-4000-8000-000000000001'),
  'pending:true',
  'guest upload forced to pending moderation and counts_toward_user_quota = true'
);

-- 7. Bob cannot self-approve his pending media
select throws_ok(
  $$update public.media set moderation_status = 'approved' where id = '20000000-0000-4000-8000-000000000001'$$,
  '42501',
  null,
  'event_guest cannot self-approve media'
);

-- 8. Storage usage RPC accurately counts Bob's personal upload
select is(
  public.get_user_storage_usage('00000000-0000-4000-8000-000000000003'),
  5000000::bigint,
  'get_user_storage_usage counts personal quota-tracked media'
);

-- 9. Alice (event_admin on Event A) can approve Bob's pending media
set local "request.jwt.claims" = '{"sub":"00000000-0000-4000-8000-000000000002","role":"authenticated"}';
update public.media set moderation_status = 'approved', moderated_by = '00000000-0000-4000-8000-000000000002'
where id = '20000000-0000-4000-8000-000000000001';

select is(
  (select moderation_status::text from public.media where id = '20000000-0000-4000-8000-000000000001'),
  'approved',
  'event_admin can approve pending guest upload in their event'
);

-- 10. Studio Admin creates a quote + item and share_token RPC returns it to anon
reset role;
insert into public.quotes (id, quote_number, share_token, status, discount_paise, tax_paise)
values ('30000000-0000-4000-8000-000000000001', 'Q-2027-001', 'tok_test_share_123456', 'sent', 500000, 0);
insert into public.quote_items (quote_id, title, quantity, unit_price_paise)
values ('30000000-0000-4000-8000-000000000001', 'Wedding Photography', 1, 2000000);

set local role anon;
select is(
  (public.get_quote_by_share_token('tok_test_share_123456') -> 'quote' ->> 'total_paise')::bigint,
  1500000::bigint,
  'get_quote_by_share_token returns calculated quote total to anon'
);

-- 11. Anon cannot read quotes table directly
select is(
  (select count(*)::int from public.quotes),
  0,
  'anon cannot read public.quotes directly'
);

-- 12. Audit log is append-only (UPDATE blocked)
reset role;
insert into public.audit_logs (actor_id, action, target_type, target_id, summary)
values ('00000000-0000-4000-8000-000000000001', 'photo.approved', 'media', '20000000-0000-4000-8000-000000000001', 'Approved guest photo');

select throws_ok(
  $$update public.audit_logs set summary = 'tampered'$$,
  '42501',
  null,
  'audit_logs rejects UPDATE (append-only)'
);

select * from finish();
rollback;
