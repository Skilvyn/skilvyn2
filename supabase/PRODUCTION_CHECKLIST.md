# Skilvyn — Production checklist (0 to 100)

Everything below is done once, in this order. Do not paste secrets into chat, commits or docs.

## A. Database (Supabase → SQL Editor)

1. **Fresh project:** paste all of `supabase/FULL_DATABASE_SETUP.sql` → Run. It has no demo or sample data.
   Read the check table at the bottom; every row should say OK.
2. **Existing project that already ran the older files:** run only what is missing
   (`supabase/gmail-auth-email.sql`, and the Part 9 security block if not yet run).
3. Create your admin user: Authentication → Users → Add user (tick *Auto Confirm User*), then run the
   "ADMIN BOOTSTRAP" snippet at the bottom of `FULL_DATABASE_SETUP.sql` with your admin email.
4. **If the database ever had demo/test data:** run `supabase/production-cleanup.sql` once and read the
   NOTICE lines. The final SELECT must show `0, 0, 0`.
5. Set real values in the admin settings (course price, GST, payout limits) from the admin panel / settings table.

## B. Supabase Auth settings (Dashboard → Authentication)

1. Providers → Email: **Confirm email = OFF**, **Secure email change = OFF**.
2. Providers → Google: enable it, paste the Google OAuth client ID and secret
   (Google Cloud → APIs & Services → Credentials → OAuth client, type Web).
   In Google Cloud add the authorized redirect URI shown in the Supabase Google provider page
   (`https://<project-ref>.supabase.co/auth/v1/callback`).
3. URL Configuration: Site URL = `https://skilvyn.com`; Redirect URLs =
   `https://skilvyn.com/**`, `https://www.skilvyn.com/**`, `https://skilvyn.com/student/auth**`, `https://skilvyn.com/earn**`.
   Remove localhost entries from production if you do not need them.
4. Password policy: minimum length 8 or more; turn on leaked-password protection if your plan allows.
5. Optional: set Rate Limits for sign-ups/sign-ins to values you are comfortable with.

## C. Edge Functions (from the repo root)

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
cp supabase/.env.functions.example supabase/.env.functions     # fill real values, never commit
npx supabase secrets set --env-file supabase/.env.functions

npx supabase functions deploy create-order verify-payment enrollment-pass media-access auth-session
npx supabase functions deploy auth-email send-email-otp verify-email-otp notify-course-update
npx supabase functions deploy request-payout affiliate-upi payout-status-sync admin-payouts admin-reconcile admin-refund admin-security
npx supabase functions deploy cashfree-webhook --no-verify-jwt
npx supabase functions deploy cashfree-payout-webhook --no-verify-jwt
```

Production secret values: `APP_URL=https://skilvyn.com`, `ALLOWED_ORIGINS=https://skilvyn.com,https://www.skilvyn.com`,
`CASHFREE_ENV=production`, `CASHFREE_PAYOUT_ENV=production`, production Cashfree keys,
a fresh `OTP_HMAC_SECRET` (32 random bytes, hex), Gmail SMTP on port 465 with an App Password.

## D. Cashfree dashboard

1. Payment Gateway → Webhooks: `https://<project-ref>.supabase.co/functions/v1/cashfree-webhook`
2. Payouts → Webhooks: `https://<project-ref>.supabase.co/functions/v1/cashfree-payout-webhook`
3. Whitelist your server IP only if Cashfree asks for it (Edge Functions use shared IPs; check Cashfree docs).
4. Switch the app to production keys only after a full sandbox test payment + refund + payout.

## E. Frontend (Vercel → Project → Settings → Environment Variables)

| Variable | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | `https://<project-ref>.supabase.co` (no spaces) |
| `VITE_SUPABASE_ANON_KEY` | the public anon key (never the service-role key) |
| `VITE_APP_URL` | `https://skilvyn.com` |
| `VITE_COURSE_PRICE` | display price, must match the server setting |
| `VITE_CASHFREE_MODE` | `production` |

Redeploy after changing variables. Add your domain in Vercel → Domains and keep HTTPS on.

## F. Go-live test (use a real, throw-away email)

1. Sign up as a student (details only), log in, log out; log in on a second device (the first session is closed).
2. Google sign-in works for both student and partner.
3. Checkout with a real small payment → enrollment becomes active only after the webhook/verification.
4. Referral link / code → partner wallet credited, commission split matches the admin settings.
5. Partner withdrawal → payout status moves to success via the payout webhook.
6. Footer links (call, WhatsApp, Instagram) open correctly on mobile.

## G. Security housekeeping

1. **Rotate every secret that was ever pasted in chat or logs:** Supabase service-role key, Cashfree app/secret and
   payout keys, Gmail App Password, `OTP_HMAC_SECRET`. Then re-run `secrets set` and redeploy.
2. `.env` and `supabase/.env.functions` stay git-ignored. Never prefix secrets with `VITE_`.
3. Back up: Supabase → Database → Backups (enable PITR on a paid plan).
4. Delete leftover test users in Authentication → Users.
