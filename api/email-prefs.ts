import {
  VercelRequest,
  VercelResponse,
  setCorsHeaders,
  getEmailState,
  saveEmailState,
  getUserById,
  verifyEmailPrefsToken,
  appendLedgerEntry,
} from './_db.js';
import { getCanonicalSiteUrl, sendTransactionalEmail } from './_email.js';
import { escapeHtml } from './_emailTemplates.js';

function renderPrefsPage(opts: {
  title: string;
  heading: string;
  body: string;
  actionUrl?: string;
  actionLabel?: string;
  siteUrl: string;
}): string {
  const actionBtn =
    opts.actionUrl && opts.actionLabel
      ? `<a href="${opts.actionUrl}" style="display:inline-block;margin-top:16px;margin-right:10px;padding:12px 22px;border-radius:10px;background:#161A28;border:1px solid #2A314A;color:#E2E8F0;font-weight:800;font-size:13px;text-decoration:none;">${escapeHtml(
          opts.actionLabel
        )}</a>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${escapeHtml(opts.title)} — PokéMint</title>
</head>
<body style="margin:0;padding:40px 16px;background:#05060A;color:#FFFFFF;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="max-width:520px;margin:0 auto;background:#0B0D14;border:1px solid #232738;border-radius:20px;padding:32px 28px;text-align:center;">
    <div style="font-size:24px;font-weight:900;letter-spacing:-0.5px;margin-bottom:20px;">
      POKÉ<span style="color:#CCFF00;">MINT</span>
    </div>
    <h1 style="margin:0 0 12px 0;font-size:22px;font-weight:900;">${escapeHtml(opts.heading)}</h1>
    <p style="margin:0 0 20px 0;color:#CBD5E1;font-size:14px;line-height:1.6;">${escapeHtml(
      opts.body
    )}</p>
    <div>
      ${actionBtn}
      <a href="${opts.siteUrl}" style="display:inline-block;margin-top:16px;padding:12px 24px;border-radius:10px;background:#CCFF00;color:#05060A;font-weight:900;font-size:13px;text-decoration:none;text-transform:uppercase;">Return to PokéMint</a>
    </div>
    <p style="margin:24px 0 0 0;color:#64748B;font-size:11px;">
      Transactional account security &amp; password reset emails are always delivered when you request them.
    </p>
  </div>
</body>
</html>`;
}

function sendHtml(res: VercelResponse, code: number, html: string): void {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  const r = res.status(code) as any;
  if (typeof r.send === 'function') {
    r.send(html);
  } else {
    r.end(html);
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const siteUrl = getCanonicalSiteUrl();

  // =========================================================================
  // PUBLIC CONCIERGE SUPPORT TICKET DISPATCH (POST action='support_ticket')
  // Delivers real email via Resend + logs ticket in Cloud Admin Audit Ledger
  // =========================================================================
  if (req.method === 'POST' && String(req.body?.action || '').trim().toLowerCase() === 'support_ticket') {
    try {
      const senderEmail = String(req.body?.senderEmail || '').trim().toLowerCase();
      const senderName = String(req.body?.senderName || 'Trainer').trim().slice(0, 80) || 'Trainer';
      const category = String(req.body?.category || 'general').trim().toLowerCase().slice(0, 32);
      const subject = String(req.body?.subject || '').trim().slice(0, 160);
      const message = String(req.body?.message || '').trim().slice(0, 4000);
      const userId = String(req.body?.userId || 'GUEST').trim();

      if (!senderEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(senderEmail)) {
        return res.status(400).json({ success: false, error: 'A valid reply email address is required.' });
      }
      if (!subject) {
        return res.status(400).json({ success: false, error: 'Please include a subject line.' });
      }
      if (message.length < 10) {
        return res.status(400).json({ success: false, error: 'Message must be at least 10 characters.' });
      }

      const ticketId = `TKT-${Date.now().toString(36).toUpperCase()}`;
      const supportInbox = (process.env.SUPPORT_FORWARD_EMAIL || 'golivelive113@gmail.com').trim();
      const mailSubject = `[PokéMint Support ${ticketId} · ${category.toUpperCase()}] ${subject}`;
      const submittedIso = new Date().toUTCString();

      const text = [
        `PokéMint Support Desk Ticket ${ticketId}`,
        `Submitted: ${submittedIso}`,
        `From: ${senderName} <${senderEmail}>`,
        `Trainer ID: ${userId}`,
        `Category: ${category.toUpperCase()}`,
        `Subject: ${subject}`,
        '',
        'Message:',
        message,
        '',
        `Reply directly to this email to respond to ${senderEmail}.`,
      ].join('\n');

      const html = `
<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;background:#05060A;color:#FFFFFF;padding:28px 24px;border-radius:18px;max-width:580px;margin:0 auto;border:1px solid #232738;">
  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px;">
    <strong style="font-size:20px;letter-spacing:-0.4px;">POKÉ<span style="color:#CCFF00;">MINT</span> <span style="color:#94A3B8;font-size:12px;font-weight:700;">SUPPORT DESK</span></strong>
    <span style="font-family:monospace;font-size:12px;color:#14F195;background:#0B1F17;border:1px solid #14F19555;padding:3px 8px;border-radius:6px;">${escapeHtml(ticketId)}</span>
  </div>
  <div style="background:#0E111B;border:1px solid #1E2436;border-radius:12px;padding:16px;font-size:13px;line-height:1.6;color:#CBD5E1;">
    <div><strong style="color:#FFFFFF;">From:</strong> ${escapeHtml(senderName)} &lt;<a href="mailto:${escapeHtml(senderEmail)}" style="color:#CCFF00;">${escapeHtml(senderEmail)}</a>&gt;</div>
    <div><strong style="color:#FFFFFF;">Trainer ID:</strong> ${escapeHtml(userId)}</div>
    <div><strong style="color:#FFFFFF;">Category:</strong> ${escapeHtml(category.toUpperCase())}</div>
    <div><strong style="color:#FFFFFF;">Subject:</strong> ${escapeHtml(subject)}</div>
    <div><strong style="color:#FFFFFF;">Submitted:</strong> ${escapeHtml(submittedIso)}</div>
  </div>
  <div style="background:#0B0D14;border:1px solid #232738;border-radius:12px;padding:18px;margin-top:14px;font-size:14px;line-height:1.65;color:#F1F5F9;white-space:pre-wrap;">${escapeHtml(message)}</div>
  <p style="margin:16px 0 0 0;color:#64748B;font-size:11px;">Hit <strong>Reply</strong> in your email client to reply directly to ${escapeHtml(senderEmail)}.</p>
</div>`.trim();

      const mailRes = await sendTransactionalEmail({
        to: supportInbox,
        replyTo: senderEmail,
        subject: mailSubject,
        html,
        text,
        tags: [{ name: 'category', value: 'support_ticket' }],
      });

      // Best-effort confirmation receipt to sender (succeeds for all external senders once pokeymint.com DKIM is verified)
      if (senderEmail !== supportInbox.toLowerCase()) {
        await sendTransactionalEmail({
          to: senderEmail,
          subject: `We received your PokéMint support ticket (${ticketId})`,
          text: `Hi ${senderName},\n\nWe received your PokéMint support request (${ticketId}): "${subject}".\nOur concierge desk typically replies within 12–24 hours.\n\n— PokéMint Support Desk (${siteUrl})`,
          html: `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;background:#05060A;color:#FFF;padding:26px;border-radius:16px;max-width:540px;margin:0 auto;border:1px solid #232738;"><h2 style="margin:0 0 10px 0;color:#CCFF00;font-size:18px;">Support Ticket Received (${escapeHtml(ticketId)})</h2><p style="color:#CBD5E1;font-size:13px;line-height:1.6;">Hi <strong>${escapeHtml(senderName)}</strong>, your inquiry regarding <strong>${escapeHtml(subject)}</strong> has been logged with the PokéMint Concierge Desk. Our team typically responds within 12–24 hours.</p><a href="${siteUrl}" style="display:inline-block;margin-top:12px;padding:10px 20px;background:#CCFF00;color:#05060A;font-weight:900;border-radius:8px;text-decoration:none;font-size:12px;text-transform:uppercase;">Return to PokéMint</a></div>`,
          tags: [{ name: 'category', value: 'support_ack' }],
        }).catch(() => {});
      }

      await appendLedgerEntry({
        userId: userId || 'GUEST',
        username: senderName,
        type: 'admin_grant',
        amountCoins: 0,
        gateway: 'internal',
        details: `Support Ticket ${ticketId} [${category.toUpperCase()}] from ${senderEmail}: "${subject}" — ${mailRes.delivered ? 'Delivered to support inbox' : 'Logged in cloud ledger'}.`,
        status: 'completed',
      });

      return res.status(200).json({
        success: true,
        ticketId,
        delivered: mailRes.delivered,
        provider: mailRes.provider,
      });
    } catch (err: any) {
      console.error('Support ticket dispatch error:', err);
      return res.status(500).json({
        success: false,
        error: 'Unable to submit support inquiry right now. Please email support@pokeymint.com.',
      });
    }
  }

  const uid = String(req.query?.uid || req.body?.uid || '').trim();
  const token = String(req.query?.token || req.body?.token || '').trim();
  const rawAction = String(req.query?.action || req.body?.action || 'unsubscribe')
    .trim()
    .toLowerCase();

  const wantsJson =
    String(req.headers?.accept || '').includes('application/json') &&
    !String(req.headers?.accept || '').includes('text/html');

  if (!uid || !token || !verifyEmailPrefsToken(uid, token)) {
    if (wantsJson) {
      return res.status(400).json({ success: false, error: 'Invalid or expired preference link.' });
    }
    return sendHtml(
      res,
      400,
      renderPrefsPage({
        title: 'Invalid Link',
        heading: 'Invalid Email Preference Link',
        body: 'This unsubscribe link is invalid or incomplete. You can also manage email preferences anytime inside your PokéMint profile settings.',
        siteUrl,
      })
    );
  }

  try {
    const isResubscribe = rawAction === 'resubscribe';
    const [state, user] = await Promise.all([getEmailState(uid), getUserById(uid)]);

    state.unsubscribed = !isResubscribe;
    if (isResubscribe) {
      delete state.unsubscribedAt;
    } else {
      state.unsubscribedAt = Date.now();
    }
    await saveEmailState(state);

    // RFC 8058 One-Click Unsubscribe POST returns 200 OK cleanly
    if (req.method === 'POST' || wantsJson) {
      return res.status(200).json({
        success: true,
        userId: uid,
        subscribed: !state.unsubscribed,
      });
    }

    const toggleAction = isResubscribe ? 'unsubscribe' : 'resubscribe';
    const toggleUrl = `${siteUrl}/api/email-prefs?uid=${encodeURIComponent(
      uid
    )}&token=${encodeURIComponent(token)}&action=${toggleAction}`;

    return sendHtml(
      res,
      200,
      renderPrefsPage({
        title: isResubscribe ? 'Re-subscribed' : 'Unsubscribed',
        heading: isResubscribe
          ? `Welcome back${user?.profile.username ? `, ${user.profile.username}` : ''}!`
          : 'You have been unsubscribed',
        body: isResubscribe
          ? 'You are now re-subscribed to PokéMint Tuesday Vault Reports, Friday Night Rips, and collector alerts.'
          : 'You will no longer receive PokéMint Tuesday/Friday vault drops or follow-up emails. Changed your mind? Re-subscribe in one click below.',
        actionUrl: toggleUrl,
        actionLabel: isResubscribe ? 'Unsubscribe Again' : 'Re-subscribe in 1 Click',
        siteUrl,
      })
    );
  } catch (err: any) {
    console.error('email-prefs error:', err);
    return res.status(500).json({
      success: false,
      error: 'Could not update email preferences.',
    });
  }
}
