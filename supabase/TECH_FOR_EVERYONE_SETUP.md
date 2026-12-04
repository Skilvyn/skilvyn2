# Tech for Everyone — setup

## 1. Database
**Fresh project (recommended):** open `supabase/FULL_DATABASE_SETUP.sql`, paste the whole file into the Supabase SQL Editor and run it once. It builds the complete database (base schema, school portal, TechSphere, payments, affiliates, Cashfree payouts, contact form, RLS, storage) and ends with a check table. Then create your admin user and run the "ADMIN BOOTSTRAP" snippet at the bottom of that file. You can skip the rest of this section 1.

**Existing project (upgrade path):** run the individual files below in order.

Run `supabase/tech-for-everyone.sql` in the Supabase SQL Editor.

Ensure `profiles.role` accepts `online_student` and `affiliate` (script extends enum when present).

Then run `supabase/student-signup-otp.sql` (signup fields, `email_otps` table, Gmail change guard, and drops the automatic class-invite trigger).

Then run `supabase/affiliate-portal.sql` (partner terms columns, wallet-edit guard, UPI column checks; the `affiliates_upi_format` regex uses `{2,255}` because PostgreSQL rejects larger repetition counts).

Then run `supabase/affiliate-payouts.sql` (see section 5). It replaces the old wallet helper, adds the append-only wallet ledger, the withdrawal state machine, webhook event log, and admin settings. Run it once, in the same SQL editor, after `affiliate-portal.sql`.

## 1b. Auth emails — Gmail SMTP only (Supabase mailer is NOT used)
Password reset and email-change codes are sent by our Edge Functions
(`auth-email`, `send-email-otp`, `verify-email-otp`) through your Gmail SMTP secrets. Supabase's
built-in mailer / Authentication → SMTP are never involved, so there is no "email rate limit exceeded".

1. Run `supabase/gmail-auth-email.sql` in the SQL Editor (adds `auth_lookup_user_by_email`, service_role only).
2. **Authentication → Providers → Email → turn "Confirm email" OFF.** Sign-up now collects details only (no email OTP); with it ON, new users could not sign in.
3. **Authentication → URL Configuration**: add your site URL and `https://<your-domain>/student/auth` to Redirect URLs (password-reset link lands there).
4. Optional hardening once everything works: Authentication → Sign In / Providers → turn OFF "Allow new users to sign up" (only `auth-email` can then create users via the admin API).
5. Set `SMTP_*` + `EMAIL_FROM` secrets and deploy: `supabase functions deploy auth-email send-email-otp verify-email-otp`.
## 2. Edge functions
Deploy from repo root:

```bash
supabase functions deploy create-order
supabase functions deploy cashfree-webhook --no-verify-jwt
supabase functions deploy request-payout
supabase functions deploy affiliate-upi
supabase functions deploy cashfree-payout-webhook --no-verify-jwt
supabase functions deploy payout-status-sync
supabase functions deploy admin-payouts
supabase functions deploy notify-course-update
supabase functions deploy auth-email
supabase functions deploy send-email-otp
supabase functions deploy verify-email-otp
```

**Email policy:** only the enrollment confirmation (`purchase_confirmation`) is sent automatically
(from `verify-payment` / `cashfree-webhook`). OTP codes are sent on request. Course-update emails
are manual (`notify-course-update` is invoked by you). Google Meet invites are handled manually by
the team — there is no Calendar automation.

Set secrets:

```bash
supabase secrets set CASHFREE_APP_ID=... CASHFREE_SECRET=... CASHFREE_ENV=sandbox \
  CASHFREE_WEBHOOK_SECRET=... SMTP_HOST=smtp.gmail.com SMTP_PORT=465 SMTP_USER=... SMTP_PASS=... EMAIL_FROM="Skilvyn <you@domain.com>" \
  APP_URL=https://yourdomain.com

supabase secrets set CASHFREE_PAYOUT_ENV=sandbox CASHFREE_PAYOUT_CLIENT_ID=... \
  CASHFREE_PAYOUT_CLIENT_SECRET=... CASHFREE_PAYOUT_WEBHOOK_SECRET=...
```

## 3. Manual ops (no admin UI)
- Create rows in `batches` (name, start_date, and the Meet link you created yourself in `meet_link`).
- Allot students: set `online_students.batch_id` (+ ensure `enrolled_gmail` + `is_paid`).
- Add `course_days` materials (`material_name`, `material_url`).
- Add `recorded_lectures` (`title`, `video_url`, `thumbnail_url`, `recorded_on`).
- After content inserts, call `notify-course-update` to email paid students.

## 4. Price
Default list price **₹669** (`course_settings.course_price_paise = 66900`):
- Company net ₹500
- Affiliate ₹150 (only if valid promo)
- Remainder ≈ Cashfree PG fee

## 5. Partner UPI payouts (Cashfree Payouts)

Withdrawals are sent only from Edge Functions to a partner's **verified UPI ID**. The browser never calls Cashfree and never receives credentials.

### 5a. Database
1. Run `supabase/affiliate-portal.sql` (if not already done).
2. Run `supabase/affiliate-payouts.sql`. It creates:
   - `affiliate_wallet_ledger`: append-only entries (credit, reserve, release, paid, reversal, adjustment). `affiliates.wallet_balance_paise` is a cache kept in sync by trigger.
   - `payout_requests` state machine: `requested → processing → success | failed | reversed`. Only trusted status lookups or verified webhooks can set `success`.
   - `payout_status_events` (webhook/event idempotency) and `affiliate_upi_attempts` (rate limiting).
   - `affiliate_payout_settings` (single row: `payouts_enabled` default **false**, min ₹100, max ₹50,000).
   - Reconciliation (`reconcile_affiliate_wallets`) and the admin-only RPCs.
3. The migration drops the old `adjust_affiliate_wallet` helper. Do not recreate it; it bypasses the ledger.

### 5b. Cashfree dashboard (sandbox first)
1. Log in to the Cashfree dashboard and switch to **Sandbox**.
2. Enable **Payouts** for the account and copy the Payouts **Client ID** and **Client Secret** (not the PG keys).
3. Under **Payouts → Webhooks**, add the endpoint:
   `https://<your-project-ref>.supabase.co/functions/v1/cashfree-payout-webhook`
   and subscribe to the transfer status events (success, failed, reversed).
4. Copy the webhook secret Cashfree shows. If you do not set `CASHFREE_PAYOUT_WEBHOOK_SECRET`, the client secret is used as a fallback, per Cashfree's guidance. Set it explicitly for production.
5. Add a sandbox bank/UPI test beneficiary only as per Cashfree's sandbox documentation. Do not use real customer UPI IDs in sandbox.

### 5c. Environment variables (Edge Function secrets only)
| Name | Value |
| --- | --- |
| `CASHFREE_PAYOUT_ENV` | `sandbox` or `production` (required, no default) |
| `CASHFREE_PAYOUT_CLIENT_ID` | Payouts client id |
| `CASHFREE_PAYOUT_CLIENT_SECRET` | Payouts client secret |
| `CASHFREE_PAYOUT_WEBHOOK_SECRET` | Webhook signing secret (recommended) |

If any value is missing, the admin panel shows **Not configured**, withdrawals stay disabled, and the partner sees a clear message. There is no silent fallback to fake success.

### 5d. Sandbox test (must pass before any live use)
1. In **Admin → Partner Payouts**, confirm the status shows **Connected · Sandbox**.
2. Enable withdrawals (confirmation dialog).
3. As a test partner, save a UPI ID and verify it (Cashfree validation).
4. Credit a test commission, request a withdrawal, and confirm it moves to **processing**, then **success** after the Cashfree status check or webhook.
5. Trigger one failure case in sandbox if Cashfree supports it, and confirm the amount is restored to the wallet.
6. Run **Reconcile**: it must report no issues.

### 5e. Production activation (only after 5d passes)
1. Set `CASHFREE_PAYOUT_ENV=production` and production Payouts credentials. Redeploy the payout functions.
2. Enable withdrawals in the admin panel, confirming the **LIVE** prompt.
3. Start with a single small controlled transfer (for example ₹100) to an internal UPI ID you own. Confirm success in Cashfree and in the admin panel.
4. Keep the minimum/maximum limits conservative for the first week and check the reconciliation panel daily.
5. Schedule `payout-status-sync` (Supabase cron or an external scheduler, authenticated with the service role) so unresolved payouts are re-checked.

### 5f. Operational rules
- Never edit a historical payout row. Use **Manual wallet adjustment** for corrections; it creates an attributed ledger entry.
- A payout with no Cashfree record can be resolved as unsent only with a written reason. The reserved amount is then released.
- Pause a single partner from **Partner payout eligibility** without affecting other partners.
