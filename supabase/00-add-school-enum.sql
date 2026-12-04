-- ============================================================
-- QUERY 1 — Run ONLY this file first (one click Run)
-- Wait for green success before running the next script.
-- ============================================================

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_enum e
    JOIN pg_type t ON e.enumtypid = t.oid
    WHERE t.typname = 'user_role'
      AND e.enumlabel = 'school'
  ) THEN
    ALTER TYPE user_role ADD VALUE 'school';
  END IF;
END $$;

-- You should see "school" in the list below:
SELECT e.enumlabel AS user_role_value
FROM pg_enum e
JOIN pg_type t ON e.enumtypid = t.oid
WHERE t.typname = 'user_role'
ORDER BY e.enumsortorder;
