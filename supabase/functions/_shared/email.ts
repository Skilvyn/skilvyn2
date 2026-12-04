import { SMTPClient } from 'https://deno.land/x/denomailer@1.6.0/mod.ts';
import { adminClient } from './supabase.ts';

// SMTP mail sender (no paid API needed). Works with Gmail / Google Workspace (app password),
// Zoho, Brevo, Outlook, or any provider that exposes SMTP.
// NOTE: Supabase Edge Functions block outbound ports 25 and 587 — use port 465 (implicit TLS).

function stripHeaderBreaks(value: string): string {
  // Prevents header injection through CR/LF in recipient or subject
  return value.replace(/[\r\n]+/g, ' ').trim();
}

export async function sendEmail(params: {
  to: string;
  subject: string;
  html: string;
  template: string;
  payload?: Record<string, unknown>;
}) {
  const host = Deno.env.get('SMTP_HOST');
  const user = Deno.env.get('SMTP_USER');
  const pass = Deno.env.get('SMTP_PASS');
  const port = Number(Deno.env.get('SMTP_PORT') || '465');
  const from = Deno.env.get('EMAIL_FROM') || (user ? `Skilvyn <${user}>` : '');
  const admin = adminClient();

  if (!host || !user || !pass || !from) {
    await admin.from('email_log').insert({
      recipient: params.to,
      template: params.template,
      payload: { ...params.payload, skipped: true, reason: 'SMTP settings missing' },
      status: 'skipped',
    });
    return { skipped: true };
  }

  const to = stripHeaderBreaks(params.to);
  const subject = stripHeaderBreaks(params.subject);

  const client = new SMTPClient({
    connection: {
      hostname: host,
      port,
      tls: port === 465,
      auth: { username: user, password: pass },
    },
  });

  let ok = false;
  let failure = '';
  try {
    await client.send({
      from,
      to,
      subject,
      content: 'Please view this email in an HTML-capable email client.',
      html: params.html,
    });
    ok = true;
  } catch (e) {
    failure = e instanceof Error ? e.message : 'SMTP send failed';
  } finally {
    try {
      await client.close();
    } catch {
      // ignore close errors
    }
  }

  await admin.from('email_log').insert({
    recipient: params.to,
    template: params.template,
    payload: ok ? (params.payload ?? {}) : { ...(params.payload ?? {}), error: failure.slice(0, 200) },
    status: ok ? 'sent' : 'failed',
  });

  if (!ok) {
    throw new Error('Email delivery failed');
  }
  return { skipped: false };
}
