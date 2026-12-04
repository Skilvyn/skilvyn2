-- ═══════════════════════════════════════════════════════════════════════════
-- Gmail-only auth emails (no Supabase built-in mailer)
-- Run once in Supabase SQL Editor. Safe to re-run.
-- ═══════════════════════════════════════════════════════════════════════════

-- Lets the `auth-email` Edge Function (service_role only) find an auth user by
-- email without paginating the whole user list. Never callable by anon/authenticated.
CREATE OR REPLACE FUNCTION public.auth_lookup_user_by_email(p_email text)
RETURNS TABLE (id uuid, email_confirmed boolean)
LANGUAGE sql
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT u.id, (u.email_confirmed_at IS NOT NULL)
  FROM auth.users u
  WHERE lower(u.email) = lower(p_email)
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.auth_lookup_user_by_email(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.auth_lookup_user_by_email(text) TO service_role;

-- Faster OTP lookups by email + purpose.
CREATE INDEX IF NOT EXISTS email_otps_email_purpose_created_idx
  ON public.email_otps (email, purpose, created_at DESC);
