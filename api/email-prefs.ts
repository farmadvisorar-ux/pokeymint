import {
  VercelRequest,
  VercelResponse,
  setCorsHeaders,
  getEmailState,
  saveEmailState,
  getUserById,
  verifyEmailPrefsToken,
} from './_db.js';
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

  const siteUrl = (process.env.PUBLIC_SITE_URL || 'https://pokeymint.com').replace(/\/$/, '');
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
