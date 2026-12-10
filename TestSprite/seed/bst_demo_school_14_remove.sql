-- Removes only the "[Demo]" rows added by bst_demo_school_14_seed.sql.
BEGIN;
DELETE FROM news_flash WHERE tenant_id = 'bst_demo_school_14' AND headline LIKE '[Demo]%';
-- ticket types and manual methods cascade with the event; registrations/orders made by tests are removed first
DELETE FROM event_attendee WHERE event_id IN (SELECT id FROM event_details WHERE tenant_id = 'bst_demo_school_14' AND title LIKE '[Demo]%');
DELETE FROM event_details WHERE tenant_id = 'bst_demo_school_14' AND title LIKE '[Demo]%';
COMMIT;
