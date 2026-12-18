/**
 * PokéMint Transactional Email Delivery Engine (Serverless — Zero Extra Dependencies)
 * Automatically delivers branded HTML emails when any of these env vars is set in Vercel:
 *   - RESEND_API_KEY   (Recommended — https://resend.com — 3,000 free emails/mo)
 *   - BREVO_API_KEY    (https://brevo.com)
 *   - SENDGRID_API_KEY (https://sendgrid.com)
 * Optional:
 *   - EMAIL_FROM       (Defaults to "PokéMint <noreply@pokeymint.com>" or Resend onboarding sender)
 *   - PUBLIC_SITE_URL  (Defaults to "https://pokeymint.com")
 */

import crypto from 'node:crypto';

export interface EmailSendResult {
  delivered: boolean;
  configured: boolean;
  provider: 'resend' | 'brevo' | 'sendgrid' | 'none';
  error?: string;
}

/**
 * Returns the canonical non-redirecting public site URL so RFC 8058 One-Click
 * POST unsubscribe webhooks, password-reset links, and email image assets hit
 * HTTP 200 directly without an apex->www HTTP 308 redirect hop.
 */
export function getCanonicalSiteUrl(overrideUrl?: string): string {
  const raw = String(overrideUrl || process.env.PUBLIC_SITE_URL || 'https://www.pokeymint.com')
    .trim()
    .replace(/\/$/, '');
  if (raw === 'https://pokeymint.com' || raw === 'http://pokeymint.com') {
    return 'https://www.pokeymint.com';
  }
  return raw || 'https://www.pokeymint.com';
}

const RESEND_FALLBACK_FROM = 'PokéMint <onboarding@resend.dev>';
let resendDomainFallbackUntilMs = 0;

async function fetchWithResend429Retry(
  doFetch: () => Promise<Response>,
  maxRetries = 3
): Promise<Response> {
  let attempt = 0;
  while (true) {
    const res = await doFetch();
    if (res.status !== 429 || attempt >= maxRetries) {
      return res;
    }
    attempt++;
    const retryAfterSec = Number(res.headers.get('retry-after'));
    const waitMs =
      Number.isFinite(retryAfterSec) && retryAfterSec > 0
        ? Math.min(retryAfterSec * 1000, 3000)
        : 650 * attempt;
    await new Promise((r) => setTimeout(r, waitMs));
  }
}

export function getEmailProviderStatus(): {
  configured: boolean;
  provider: 'resend' | 'brevo' | 'sendgrid' | 'none';
  fromAddress: string;
} {
  const fromAddress = process.env.EMAIL_FROM || 'PokéMint <noreply@pokeymint.com>';
  if (process.env.RESEND_API_KEY) {
    return { configured: true, provider: 'resend', fromAddress };
  }
  if (process.env.BREVO_API_KEY) {
    return { configured: true, provider: 'brevo', fromAddress };
  }
  if (process.env.SENDGRID_API_KEY) {
    return { configured: true, provider: 'sendgrid', fromAddress };
  }
  return { configured: false, provider: 'none', fromAddress };
}

export interface OutboundEmail {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Optional Reply-To override (defaults to support@pokeymint.com). */
  replyTo?: string;
  /** Extra headers, e.g. List-Unsubscribe for marketing mail. */
  headers?: Record<string, string>;
  /** Resend tags for analytics (letters, numbers, _ and - only). */
  tags?: { name: string; value: string }[];
}

export async function sendTransactionalEmail(params: OutboundEmail): Promise<EmailSendResult> {
  const status = getEmailProviderStatus();

  if (!status.configured) {
    return {
      delivered: false,
      configured: false,
      provider: 'none',
      error: 'No email API key configured (add RESEND_API_KEY in Vercel Environment Variables).',
    };
  }

  // 1. Resend API
  if (status.provider === 'resend' && process.env.RESEND_API_KEY) {
    try {
      const entityRefId = crypto.randomUUID();
      const attemptSend = async (fromAddr: string) =>
        fetchWithResend429Retry(() =>
          fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: fromAddr,
              to: [params.to],
              reply_to: params.replyTo || 'support@pokeymint.com',
              subject: params.subject,
              html: params.html,
              text: params.text,
              headers: {
                'X-Entity-Ref-ID': entityRefId,
                ...(params.headers || {}),
              },
              ...(params.tags ? { tags: params.tags } : {}),
            }),
          })
        );

      const useCachedFallback =
        !process.env.EMAIL_FROM && Date.now() < resendDomainFallbackUntilMs;
      let res = await attemptSend(useCachedFallback ? RESEND_FALLBACK_FROM : status.fromAddress);

      // If custom domain isn't verified in Resend yet, cache fallback briefly & retry with Resend's onboarding sender
      if (!res.ok && !useCachedFallback && !process.env.EMAIL_FROM) {
        const errText = await res.text().catch(() => '');
        if (errText.toLowerCase().includes('domain') || res.status === 403) {
          resendDomainFallbackUntilMs = Date.now() + 2 * 60 * 1000;
          res = await attemptSend(RESEND_FALLBACK_FROM);
        } else {
          return {
            delivered: false,
            configured: true,
            provider: 'resend',
            error: `Resend HTTP ${res.status}: ${errText}`,
          };
        }
      }

      if (!res.ok) {
        const errText = await res.text().catch(() => '');
        return {
          delivered: false,
          configured: true,
          provider: 'resend',
          error: `Resend HTTP ${res.status}: ${errText}`,
        };
      }

      return { delivered: true, configured: true, provider: 'resend' };
    } catch (err: any) {
      return {
        delivered: false,
        configured: true,
        provider: 'resend',
        error: err?.message || 'Resend network error',
      };
    }
  }

  // 2. Brevo API
  if (status.provider === 'brevo' && process.env.BREVO_API_KEY) {
    try {
      const emailMatch = status.fromAddress.match(/<([^>]+)>/);
      const senderEmail = emailMatch ? emailMatch[1] : 'noreply@pokeymint.com';
      const res = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: {
          'api-key': process.env.BREVO_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'PokéMint', email: senderEmail },
          to: [{ email: params.to }],
          subject: params.subject,
          htmlContent: params.html,
          textContent: params.text,
          ...(params.headers ? { headers: params.headers } : {}),
        }),
      });
      if (!res.ok) {
        return {
          delivered: false,
          configured: true,
          provider: 'brevo',
          error: `Brevo HTTP ${res.status}: ${await res.text().catch(() => '')}`,
        };
      }
      return { delivered: true, configured: true, provider: 'brevo' };
    } catch (err: any) {
      return {
        delivered: false,
        configured: true,
        provider: 'brevo',
        error: err?.message || 'Brevo network error',
      };
    }
  }

  // 3. SendGrid API
  if (status.provider === 'sendgrid' && process.env.SENDGRID_API_KEY) {
    try {
      const emailMatch = status.fromAddress.match(/<([^>]+)>/);
      const senderEmail = emailMatch ? emailMatch[1] : 'noreply@pokeymint.com';
      const res = await fetch('https://api.sendgrid.com/v3/mail/send', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.SENDGRID_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          personalizations: [{ to: [{ email: params.to }] }],
          from: { email: senderEmail, name: 'PokéMint' },
          subject: params.subject,
          content: [
            { type: 'text/plain', value: params.text },
            { type: 'text/html', value: params.html },
          ],
        }),
      });
      if (!res.ok) {
        return {
          delivered: false,
          configured: true,
          provider: 'sendgrid',
          error: `SendGrid HTTP ${res.status}: ${await res.text().catch(() => '')}`,
        };
      }
      return { delivered: true, configured: true, provider: 'sendgrid' };
    } catch (err: any) {
      return {
        delivered: false,
        configured: true,
        provider: 'sendgrid',
        error: err?.message || 'SendGrid network error',
      };
    }
  }

  return { delivered: false, configured: false, provider: 'none' };
}

/**
 * Sends many emails efficiently. Uses Resend's batch endpoint (100 per call) when
 * available, otherwise falls back to paced sequential sends.
 */
export async function sendBulkEmails(
  messages: OutboundEmail[]
): Promise<{ delivered: number; failed: number; errors: string[]; deliveredTo: string[] }> {
  const out = { delivered: 0, failed: 0, errors: [] as string[], deliveredTo: [] as string[] };
  if (messages.length === 0) return out;
  const status = getEmailProviderStatus();
  const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

  if (status.provider === 'resend' && process.env.RESEND_API_KEY) {
    for (let i = 0; i < messages.length; i += 100) {
      const chunk = messages.slice(i, i + 100);
      try {
        const postBatch = (fromAddr: string) =>
          fetchWithResend429Retry(() =>
            fetch('https://api.resend.com/emails/batch', {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(
                chunk.map((m) => ({
                  from: fromAddr,
                  to: [m.to],
                  reply_to: 'support@pokeymint.com',
                  subject: m.subject,
                  html: m.html,
                  text: m.text,
                  headers: {
                    'X-Entity-Ref-ID': crypto.randomUUID(),
                    ...(m.headers || {}),
                  },
                  ...(m.tags ? { tags: m.tags } : {}),
                }))
              ),
            })
          );

        const useCachedFallback =
          !process.env.EMAIL_FROM && Date.now() < resendDomainFallbackUntilMs;
        let res = await postBatch(useCachedFallback ? RESEND_FALLBACK_FROM : status.fromAddress);
        if (!res.ok && !useCachedFallback && !process.env.EMAIL_FROM) {
          const errText = await res.text().catch(() => '');
          if (errText.toLowerCase().includes('domain') || res.status === 403) {
            resendDomainFallbackUntilMs = Date.now() + 2 * 60 * 1000;
            res = await postBatch(RESEND_FALLBACK_FROM);
          } else {
            out.failed += chunk.length;
            out.errors.push(`Resend batch HTTP ${res.status}: ${errText}`);
            continue;
          }
        }
        if (res.ok) {
          out.delivered += chunk.length;
          out.deliveredTo.push(...chunk.map((m) => m.to));
        } else {
          out.failed += chunk.length;
          out.errors.push(`Resend batch HTTP ${res.status}: ${await res.text().catch(() => '')}`);
        }
      } catch (err: any) {
        out.failed += chunk.length;
        out.errors.push(err?.message || 'Resend batch network error');
      }
      if (i + 100 < messages.length) await sleep(700);
    }
    return out;
  }

  for (const m of messages) {
    const r = await sendTransactionalEmail(m);
    if (r.delivered) {
      out.delivered++;
      out.deliveredTo.push(m.to);
    } else {
      out.failed++;
      if (r.error) out.errors.push(r.error);
    }
    await sleep(550);
  }
  return out;
}

export async function sendPasswordResetEmail(params: {
  to: string;
  username: string;
  code: string;
  token: string;
  originUrl?: string;
}): Promise<EmailSendResult> {
  const baseUrl = getCanonicalSiteUrl(params.originUrl);
  const resetLink = `${baseUrl}/?reset_token=${encodeURIComponent(
    params.token
  )}&email=${encodeURIComponent(params.to)}`;

  const subject = `PokéMint Password Reset Code: ${params.code}`;
  const text = [
    `Hi ${params.username},`,
    '',
    'We received a request to reset the password for your PokéMint account.',
    '',
    `Your 6-Digit Reset Code: ${params.code}`,
    '',
    `Or click this 1-click link to set a new password immediately:`,
    resetLink,
    '',
    'This code and link expire in 15 minutes and can only be used once.',
    'If you did not request a password reset, you can safely ignore this email.',
    '',
    '— PokéMint Security Desk (support@pokeymint.com)',
  ].join('\n');

  const html = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #05060A; color: #FFFFFF; padding: 32px 24px; border-radius: 20px; max-width: 560px; margin: 0 auto; border: 1px solid #232738;">
  <div style="text-align: center; margin-bottom: 24px;">
    <h1 style="margin: 0; font-size: 26px; font-weight: 900; letter-spacing: -0.5px; text-transform: uppercase;">
      POKÉ<span style="color: #CCFF00;">MINT</span>
    </h1>
    <p style="color: #94A3B8; font-size: 12px; margin: 6px 0 0 0; text-transform: uppercase; letter-spacing: 1.5px;">
      Account Recovery &amp; Security
    </p>
  </div>
  <div style="background-color: #0E1018; border: 1px solid #1E2232; border-radius: 14px; padding: 24px; text-align: center;">
    <p style="color: #E2E8F0; font-size: 14px; margin: 0 0 14px 0;">
      Hi <strong>${params.username}</strong>, use the verification code below to reset your PokéMint password:
    </p>
    <div style="display: inline-block; background-color: #05060A; border: 2px solid #CCFF00; border-radius: 12px; padding: 14px 28px; margin: 12px 0; font-family: monospace; font-size: 30px; font-weight: 900; letter-spacing: 8px; color: #CCFF00;">
      ${params.code}
    </div>
    <p style="color: #94A3B8; font-size: 12px; margin: 12px 0 22px 0;">
      Expires in <strong>15 minutes</strong> · Single-use code
    </p>
    <a href="${resetLink}" style="display: inline-block; background-color: #CCFF00; color: #05060A; font-weight: 900; text-decoration: none; padding: 13px 28px; border-radius: 10px; font-size: 13px; text-transform: uppercase; letter-spacing: 0.8px;">
      Reset Password Now
    </a>
  </div>
  <p style="color: #64748B; font-size: 11px; text-align: center; margin: 20px 0 0 0; line-height: 1.5;">
    If you did not request this reset, ignore this email — your account remains secure.<br/>
    Need help? Contact <a href="mailto:support@pokeymint.com" style="color: #CCFF00;">support@pokeymint.com</a>
  </p>
</div>
  `.trim();

  return sendTransactionalEmail({ to: params.to, subject, html, text });
}

export async function sendAccountSecurityEmail(params: {
  to: string;
  username: string;
  eventTitle: string;
  eventDetail: string;
}): Promise<EmailSendResult> {
  const subject = `PokéMint Security Notice: ${params.eventTitle}`;
  const text = `Hi ${params.username},\n\n${params.eventDetail}\n\nIf you did not make this change, contact support@pokeymint.com immediately.\n\n— PokéMint Security Team`;
  const html = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #05060A; color: #FFFFFF; padding: 28px 24px; border-radius: 18px; max-width: 540px; margin: 0 auto; border: 1px solid #232738;">
  <h2 style="margin: 0 0 12px 0; font-size: 20px; font-weight: 900; color: #CCFF00;">${params.eventTitle}</h2>
  <p style="color: #E2E8F0; font-size: 14px; line-height: 1.6;">Hi <strong>${params.username}</strong>,</p>
  <p style="color: #CBD5E1; font-size: 13px; line-height: 1.6;">${params.eventDetail}</p>
  <p style="color: #64748B; font-size: 11px; margin-top: 20px;">If you did not authorize this update, contact <a href="mailto:support@pokeymint.com" style="color: #CCFF00;">support@pokeymint.com</a> immediately.</p>
</div>
  `.trim();

  return sendTransactionalEmail({ to: params.to, subject, html, text });
}
