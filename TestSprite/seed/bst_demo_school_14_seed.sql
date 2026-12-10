-- Dummy data so every school feature can be exercised by the TestSprite suites.
-- Tenant: bst_demo_school_14 ONLY. Data rows only, no schema changes.
-- Idempotent: safe to run again; it updates the same "[Demo]" rows instead of duplicating them.
-- Run: node TestSprite/tools/seed-bst-demo-data.js   (or pipe into psql)
-- Remove: node TestSprite/tools/seed-bst-demo-data.js --remove

BEGIN;

-- 1. Home page news ticker (news_flash was empty)
INSERT INTO news_flash (tenant_id, headline, link_url, display_order, is_active)
SELECT 'bst_demo_school_14', v.headline, v.link_url, v.ord, true
FROM (VALUES
  ('[Demo] Admissions open for Plus One and Plus Two 2027-28', '/admissions', 1),
  ('[Demo] Annual Day 2027 tickets are on sale now', '/events', 2),
  ('[Demo] Parent-teacher meeting: register your slot', '/events', 3)
) AS v(headline, link_url, ord)
WHERE NOT EXISTS (
  SELECT 1 FROM news_flash n WHERE n.tenant_id = 'bst_demo_school_14' AND n.headline = v.headline
);

-- 2. Upcoming ticketed event (internal Stripe + manual payment, HYBRID)
INSERT INTO event_details (
  tenant_id, title, caption, description, start_date, promotion_start_date, end_date,
  start_time, end_time, timezone, location, capacity, admission_type, is_active,
  is_registration_required, from_email, payment_flow_mode, manual_payment_enabled,
  enable_qr_code, created_at, updated_at)
SELECT 'bst_demo_school_14', '[Demo] Annual Day 2027', 'Ticketed demo event for E2E tests',
  'Our annual celebration with music, dance and drama by every house. Demo data for automated tests.',
  CURRENT_DATE + 45, CURRENT_DATE, CURRENT_DATE + 45, '17:00', '21:00', e.timezone,
  'School main auditorium', 500, 'TICKETED', true, false, e.from_email, 'HYBRID', true, true, now(), now()
FROM event_details e
WHERE e.id = (SELECT min(id) FROM event_details WHERE tenant_id = 'bst_demo_school_14')
  AND NOT EXISTS (SELECT 1 FROM event_details WHERE tenant_id = 'bst_demo_school_14' AND title = '[Demo] Annual Day 2027');

UPDATE event_details SET start_date = GREATEST(start_date, CURRENT_DATE + 14),
  end_date = GREATEST(end_date, CURRENT_DATE + 14), is_active = true,
  admission_type = 'TICKETED', payment_flow_mode = 'HYBRID', manual_payment_enabled = true
WHERE tenant_id = 'bst_demo_school_14' AND title = '[Demo] Annual Day 2027';

-- 3. Upcoming free event that needs registration
INSERT INTO event_details (
  tenant_id, title, caption, description, start_date, promotion_start_date, end_date,
  start_time, end_time, timezone, location, capacity, admission_type, is_active,
  is_registration_required, from_email, allow_guests, max_guests_per_attendee, created_at, updated_at)
SELECT 'bst_demo_school_14', '[Demo] Parent-teacher meeting', 'Registration demo event for E2E tests',
  'Meet the class teachers and discuss progress. Demo data for automated tests.',
  CURRENT_DATE + 30, CURRENT_DATE, CURRENT_DATE + 30, '09:30', '13:00', e.timezone,
  'Senior block classrooms', 300, 'free', true, true, e.from_email, true, 2, now(), now()
FROM event_details e
WHERE e.id = (SELECT min(id) FROM event_details WHERE tenant_id = 'bst_demo_school_14')
  AND NOT EXISTS (SELECT 1 FROM event_details WHERE tenant_id = 'bst_demo_school_14' AND title = '[Demo] Parent-teacher meeting');

UPDATE event_details SET start_date = GREATEST(start_date, CURRENT_DATE + 14),
  end_date = GREATEST(end_date, CURRENT_DATE + 14), is_active = true, is_registration_required = true
WHERE tenant_id = 'bst_demo_school_14' AND title = '[Demo] Parent-teacher meeting';

-- 4. Ticket types for the ticketed event
INSERT INTO event_ticket_type (tenant_id, event_id, name, description, price, code,
  available_quantity, sold_quantity, remaining_quantity, is_active, min_quantity_per_order,
  max_quantity_per_order, sort_order)
SELECT 'bst_demo_school_14', ev.id, v.name, v.descr, v.price, v.code, v.qty, 0, v.qty, true, 1, 10, v.ord
FROM (SELECT id FROM event_details WHERE tenant_id = 'bst_demo_school_14' AND title = '[Demo] Annual Day 2027') ev
CROSS JOIN (VALUES
  ('Adult', 'Parents and guests', 10.00, 'DEMO_ADULT', 300, 1),
  ('Student', 'Students of any class', 5.00, 'DEMO_STUDENT', 200, 2),
  ('Family pass', 'Two adults and two children', 25.00, 'DEMO_FAMILY', 50, 3)
) AS v(name, descr, price, code, qty, ord)
ON CONFLICT (event_id, code) DO UPDATE SET is_active = true, price = EXCLUDED.price,
  available_quantity = EXCLUDED.available_quantity,
  remaining_quantity = EXCLUDED.available_quantity - event_ticket_type.sold_quantity;

-- 5. Manual payment methods for the ticketed event
INSERT INTO event_manual_payment_method (tenant_id, event_id, payment_method_type, is_enabled,
  display_order, payee_name, payment_handle, instructions)
SELECT 'bst_demo_school_14', ev.id, v.t, true, v.ord, v.payee, v.handle, v.instr
FROM (SELECT id FROM event_details WHERE tenant_id = 'bst_demo_school_14' AND title = '[Demo] Annual Day 2027') ev
CROSS JOIN (VALUES
  ('ZELLE_MANUAL', 1, 'BST Demo School PTA', 'pta@example.com', 'Put your ticket order number in the memo.'),
  ('CASH', 2, 'School office', NULL, 'Pay at the school office, 9am to 3pm on weekdays.')
) AS v(t, ord, payee, handle, instr)
ON CONFLICT (tenant_id, event_id, payment_method_type) DO UPDATE SET is_enabled = true,
  payee_name = EXCLUDED.payee_name, payment_handle = EXCLUDED.payment_handle, instructions = EXCLUDED.instructions;

COMMIT;

-- Summary
SELECT 'news_flash' AS what, count(*) FROM news_flash WHERE tenant_id = 'bst_demo_school_14' AND headline LIKE '[Demo]%'
UNION ALL SELECT 'demo events', count(*) FROM event_details WHERE tenant_id = 'bst_demo_school_14' AND title LIKE '[Demo]%'
UNION ALL SELECT 'ticket types', count(*) FROM event_ticket_type WHERE tenant_id = 'bst_demo_school_14' AND code LIKE 'DEMO_%'
UNION ALL SELECT 'manual methods', count(*) FROM event_manual_payment_method m JOIN event_details e ON e.id = m.event_id
  WHERE e.tenant_id = 'bst_demo_school_14' AND e.title LIKE '[Demo]%';
