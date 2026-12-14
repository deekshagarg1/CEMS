-- Safe non-destructive migration for dcems database
-- 1. Enforce unique registration per student per event
ALTER TABLE event_registrations
  ADD UNIQUE KEY unique_reg (event_id, student_id);

-- 2. Note: Plaintext passwords in `admin` table (if any) must be hashed via bcrypt
--    (applied via backend/migrations/apply_migration.js so bcrypt hash is generated securely).
