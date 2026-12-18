import {
  VercelRequest,
  VercelResponse,
  setCorsHeaders,
  ADMIN_MASTER_PASSKEY,
  listAllUsers,
  getAllEmailStates,
  saveEmailState,
  emptyEmailState,
  signEmailPrefsToken,
  appendLedgerEntry,
  CloudUserRecord,
  EmailEngagementState,
} from './_db.js';
import {
  getCanonicalSiteUrl,
  getEmailProviderStatus,
  sendTransactionalEmail,
  sendBulkEmails,
  OutboundEmail,
} from './_email.js';
import {
  TemplateUser,
  TemplateContext,
  NewsletterEdition,
  buildUnsubscribeUrl,
  buildMarketingHeaders,
  welcomeEmail,
  freePackReminderEmail,
  firstDepositEmail,
  sovereignShowcaseEmail,
  lowBalanceEmail,
  winbackEmail,
  depositReceiptEmail,
  newsletterEmail,
  customBroadcastEmail,
} from './_emailTemplates.js';
import { fetchLiveSolPriceUsd } from './_solana.js';

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const MIN_COOLDOWN_MS = 48 * HOUR_MS; // Never send marketing/follow-up more than once every 48h

type FollowUpKey =
  | 'free_pack_reminder'
  | 'free_pack_reminder_2'
  | 'first_deposit'
  | 'sovereign_showcase'
  | 'low_balance'
  | 'winback';

function toTemplateUser(u: CloudUserRecord): TemplateUser {
  return {
    username: u.profile.username || u.profile.email.split('@')[0],
    email: u.profile.email,
    coins: u.wallet?.coins || 0,
    packsOpened: u.wallet?.packsOpened || 0,
    vaultCardCount: Array.isArray(u.vault) ? u.vault.length : u.vaultCardCount || 0,
    totalDepositedUsd: u.wallet?.totalDepositedUsd || 0,
    hasClaimedFreePack: Boolean(u.profile.hasClaimedFreePack),
  };
}

function isEligibleMarketingRecipient(u: CloudUserRecord, state: EmailEngagementState): boolean {
  if (!u.profile?.email || !u.profile.email.includes('@')) return false;
  if (u.profile.role === 'admin' || u.profile.email.toLowerCase() === 'admin@pokeymint.com') {
    return false;
  }
  // Never blast Resend synthetic test inboxes during automated runs
  if (u.profile.email.toLowerCase().endsWith('@resend.dev')) return false;
  if (state.unsubscribed) return false;
  return true;
}

/**
 * Picks the single highest-priority behavioral follow-up due for a user right now, or null.
 */
function selectDueFollowUp(
  user: CloudUserRecord,
  state: EmailEngagementState,
  nowMs: number
): FollowUpKey | null {
  if (!isEligibleMarketingRecipient(user, state)) return null;

  // Respect global 48-hour frequency cap across all lifecycle/newsletter emails
  if (state.lastSentAt && nowMs - state.lastSentAt < MIN_COOLDOWN_MS) {
    return null;
  }

  const ageMs = nowMs - (user.profile.createdAt || nowMs);
  const idleMs = nowMs - (user.updatedAt || user.profile.createdAt || nowMs);
  const sent = state.sent || {};

  // 1. Free pack unopened after 24h (1st gentle nudge)
  if (
    !user.profile.hasClaimedFreePack &&
    (user.wallet?.packsOpened || 0) === 0 &&
    ageMs >= 1 * DAY_MS &&
    !sent.free_pack_reminder
  ) {
    return 'free_pack_reminder';
  }

  // 2. First SOL deposit walkthrough after 3 days if user hasn't deposited yet
  if (
    (user.wallet?.totalDepositedUsd || 0) <= 0 &&
    ageMs >= 3 * DAY_MS &&
    !sent.first_deposit
  ) {
    return 'first_deposit';
  }

  // 3. Free pack still unopened at Day 5 (final reminder)
  if (
    !user.profile.hasClaimedFreePack &&
    (user.wallet?.packsOpened || 0) === 0 &&
    ageMs >= 5 * DAY_MS &&
    !sent.free_pack_reminder_2
  ) {
    return 'free_pack_reminder_2';
  }

  // 4. Inside the $750,000 Sovereign Vault spotlight at Day 7
  if (ageMs >= 7 * DAY_MS && !sent.sovereign_showcase) {
    return 'sovereign_showcase';
  }

  // 5. Low coin balance reload nudge for active rippers below minimum pack cost ($15 / 15,000 coins)
  const hasPlayed = (user.wallet?.packsOpened || 0) > 0 || (user.wallet?.totalDepositedUsd || 0) > 0;
  if (
    hasPlayed &&
    (user.wallet?.coins || 0) < 15000 &&
    idleMs >= 2 * DAY_MS &&
    (!sent.low_balance || nowMs - sent.low_balance >= 14 * DAY_MS)
  ) {
    return 'low_balance';
  }

  // 6. Dormant / Win-back follow-up after 14 days of inactivity (max once every 21 days)
  if (
    idleMs >= 14 * DAY_MS &&
    (!sent.winback || nowMs - sent.winback >= 21 * DAY_MS)
  ) {
    return 'winback';
  }

  return null;
}

function buildFollowUpContent(
  key: FollowUpKey,
  user: TemplateUser,
  ctx: TemplateContext
) {
  switch (key) {
    case 'free_pack_reminder':
    case 'free_pack_reminder_2':
      return freePackReminderEmail(user, ctx);
    case 'first_deposit':
      return firstDepositEmail(user, ctx);
    case 'sovereign_showcase':
      return sovereignShowcaseEmail(user, ctx);
    case 'low_balance':
      return lowBalanceEmail(user, ctx);
    case 'winback':
      return winbackEmail(user, ctx);
  }
}

async function fetchResendDomainStatus(): Promise<{
  domain: string;
  status: string;
  dkimExpected?: string;
  dkimLiveDns?: string;
  records?: { record: string; name: string; type: string; value: string; status: string }[];
} | null> {
  if (!process.env.RESEND_API_KEY) return null;
  try {
    const res = await fetch('https://api.resend.com/domains', {
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
    });
    if (!res.ok) return null;
    const data = await res.json();
    const list = Array.isArray(data?.data) ? data.data : [];
    const target = list.find((d: any) => String(d?.name || '').toLowerCase() === 'pokeymint.com');
    if (!target) return null;

    let dkimExpected: string | undefined;
    let dkimLiveDns: string | undefined;
    let records:
      | { record: string; name: string; type: string; value: string; status: string }[]
      | undefined;

    if (target.id) {
      const [detailRes, dohRes] = await Promise.all([
        fetch(`https://api.resend.com/domains/${target.id}`, {
          headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
        }),
        fetch(
          'https://cloudflare-dns.com/dns-query?name=resend._domainkey.pokeymint.com&type=TXT',
          { headers: { Accept: 'application/dns-json' } }
        ).catch(() => null),
      ]);

      if (detailRes.ok) {
        const detail = await detailRes.json();
        if (Array.isArray(detail?.records)) {
          records = detail.records.map((r: any) => ({
            record: String(r.record || ''),
            name: String(r.name || ''),
            type: String(r.type || ''),
            value: String(r.value || ''),
            status: String(r.status || 'pending'),
          }));
          const dkimRec = detail.records.find((r: any) => r.record === 'DKIM');
          if (dkimRec?.value) dkimExpected = String(dkimRec.value);
        }
      }

      if (dohRes && dohRes.ok) {
        const dohJson = await dohRes.json().catch(() => null);
        const answers = Array.isArray(dohJson?.Answer) ? dohJson.Answer : [];
        const txtAns = answers.find((a: any) => a?.type === 16 && a?.data);
        if (txtAns?.data) {
          dkimLiveDns = String(txtAns.data).replace(/^"+|"+$/g, '').replace(/"\s*"/g, '');
        }
      }
    }

    return {
      domain: target.name,
      status: target.status,
      dkimExpected,
      dkimLiveDns,
      records,
    };
  } catch {
    return null;
  }
}

function isAuthorized(req: VercelRequest): { ok: boolean; via: 'cron' | 'admin' | 'none' } {
  const adminKey = String(req.headers?.['x-admin-passkey'] || req.body?.adminPasskey || '').trim();
  if (adminKey && adminKey === ADMIN_MASTER_PASSKEY) {
    return { ok: true, via: 'admin' };
  }

  const authHeader = String(req.headers?.authorization || '').trim();
  const cronSecret = process.env.CRON_SECRET;
  if (cronSecret) {
    if (authHeader === `Bearer ${cronSecret}`) {
      return { ok: true, via: 'cron' };
    }
    return { ok: false, via: 'none' };
  }

  // Fallback for Vercel Cron invocations if CRON_SECRET isn't configured yet
  const ua = String(req.headers?.['user-agent'] || '');
  if (req.headers?.['x-vercel-cron'] || ua.includes('vercel-cron')) {
    return { ok: true, via: 'cron' };
  }

  return { ok: false, via: 'none' };
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const auth = isAuthorized(req);
  if (!auth.ok) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Valid CRON_SECRET or Admin Master Passkey required.',
    });
  }

  const siteUrl = getCanonicalSiteUrl();
  const nowDate = new Date();
  const nowMs = nowDate.getTime();
  const todayIso = nowDate.toISOString().slice(0, 10);
  const utcDay = nowDate.getUTCDay(); // 0=Sun, 2=Tue, 5=Fri

  const mode = String(req.body?.mode || req.query?.mode || 'auto').trim().toLowerCase();

  try {
    // -------------------------------------------------------------------------
    // MODE: VERIFY_DOMAIN (Triggers Resend domain DNS verification on demand)
    // -------------------------------------------------------------------------
    if (mode === 'verify_domain') {
      if (!process.env.RESEND_API_KEY) {
        return res.status(400).json({ success: false, error: 'RESEND_API_KEY is not configured.' });
      }
      const listRes = await fetch('https://api.resend.com/domains', {
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
      });
      const listData = listRes.ok ? await listRes.json() : null;
      const target = Array.isArray(listData?.data)
        ? listData.data.find((d: any) => String(d?.name || '').toLowerCase() === 'pokeymint.com')
        : null;
      if (!target?.id) {
        return res.status(404).json({ success: false, error: 'pokeymint.com domain not found in Resend.' });
      }
      await fetch(`https://api.resend.com/domains/${target.id}/verify`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}` },
      });
      await new Promise((r) => setTimeout(r, 1500));
      const domainStatus = await fetchResendDomainStatus();
      return res.status(200).json({
        success: true,
        domainStatus,
      });
    }

    // -------------------------------------------------------------------------
    // MODE: STATUS (Admin dashboard live telemetry + Resend domain check)
    // -------------------------------------------------------------------------
    if (mode === 'status') {
      const [users, states, domainStatus] = await Promise.all([
        listAllUsers(),
        getAllEmailStates(),
        fetchResendDomainStatus(),
      ]);

      const eligible = users.filter((u) =>
        isEligibleMarketingRecipient(u, states[u.profile.id] || emptyEmailState(u.profile.id))
      );
      const unsubscribed = users.filter(
        (u) => u.profile.role !== 'admin' && Boolean(states[u.profile.id]?.unsubscribed)
      );
      const dueFollowUps: Record<string, number> = {};
      for (const u of eligible) {
        const st = states[u.profile.id] || emptyEmailState(u.profile.id);
        const due = selectDueFollowUp(u, st, nowMs);
        if (due) dueFollowUps[due] = (dueFollowUps[due] || 0) + 1;
      }

      const nextTueOrFri =
        utcDay === 2
          ? 'Today (Tuesday Vault Report)'
          : utcDay === 5
          ? 'Today (Friday Night Rips)'
          : utcDay < 2
          ? 'Tuesday at 16:00 UTC (10:00 AM CST)'
          : utcDay < 5
          ? 'Friday at 16:00 UTC (10:00 AM CST)'
          : 'Tuesday at 16:00 UTC (10:00 AM CST)';

      return res.status(200).json({
        success: true,
        provider: getEmailProviderStatus(),
        domainStatus,
        schedule: {
          cron: '0 16 * * * (Daily 16:00 UTC / 10:00 AM CST)',
          newsletters: 'Tuesdays (Vault Report) & Fridays (Friday Night Rips)',
          followUps: 'Daily behavioral follow-ups (48h cooldown per trainer)',
          nextNewsletter: nextTueOrFri,
        },
        audience: {
          totalUsers: users.filter((u) => u.profile.role !== 'admin').length,
          eligibleSubscribed: eligible.length,
          unsubscribed: unsubscribed.length,
          dueFollowUps,
        },
      });
    }

    // -------------------------------------------------------------------------
    // MODE: SEND_TEST (Admin sends any single template to a test inbox)
    // -------------------------------------------------------------------------
    if (mode === 'send_test') {
      const to = String(req.body?.to || '').trim().toLowerCase();
      const template = String(req.body?.template || 'tuesday').trim().toLowerCase();
      if (!to || !to.includes('@')) {
        return res.status(400).json({ success: false, error: 'Valid "to" email address required.' });
      }

      const solPriceUsd = await fetchLiveSolPriceUsd();
      const sampleUser: TemplateUser = {
        username: String(req.body?.username || 'Collector'),
        email: to,
        coins: 45000,
        packsOpened: 6,
        vaultCardCount: 14,
        totalDepositedUsd: 100,
        hasClaimedFreePack: false,
      };
      const unsubUrl = buildUnsubscribeUrl(siteUrl, 'TRN-PREVIEW', signEmailPrefsToken('TRN-PREVIEW'));
      const ctx: TemplateContext = { siteUrl, unsubscribeUrl: unsubUrl, solPriceUsd, now: nowDate };

      let content;
      let isMarketing = true;
      switch (template) {
        case 'welcome':
          content = welcomeEmail(sampleUser, ctx);
          isMarketing = false;
          break;
        case 'free_pack':
        case 'free_pack_reminder':
          content = freePackReminderEmail(sampleUser, ctx);
          break;
        case 'first_deposit':
          content = firstDepositEmail(sampleUser, ctx);
          break;
        case 'sovereign':
        case 'sovereign_showcase':
          content = sovereignShowcaseEmail(sampleUser, ctx);
          break;
        case 'low_balance':
          content = lowBalanceEmail({ ...sampleUser, coins: 4200 }, ctx);
          break;
        case 'winback':
          content = winbackEmail(sampleUser, ctx);
          break;
        case 'deposit_receipt':
          content = depositReceiptEmail(sampleUser, ctx, {
            solAmount: 1.75,
            usd: 100,
            coins: 110000,
            bonusCoins: 10000,
            signature: '5eykt4UsFv8P8NJdTREpY1vzqKqZKvdpKuc147dw2N9d',
            solPriceUsd,
          });
          isMarketing = false;
          break;
        case 'friday':
          content = newsletterEmail(sampleUser, ctx, 'friday');
          break;
        case 'tuesday':
        default:
          content = newsletterEmail(sampleUser, ctx, 'tuesday');
          break;
      }

      const mailRes = await sendTransactionalEmail({
        to,
        subject: `[TEST] ${content.subject}`,
        html: content.html,
        text: content.text,
        headers: isMarketing ? buildMarketingHeaders(unsubUrl) : undefined,
        tags: [{ name: 'category', value: `test_${template}` }],
      });

      return res.status(mailRes.delivered ? 200 : 502).json({
        success: mailRes.delivered,
        template,
        to,
        delivered: mailRes.delivered,
        provider: mailRes.provider,
        error: mailRes.error,
      });
    }

    // -------------------------------------------------------------------------
    // MODE: CUSTOM_BROADCAST (Admin sends a custom engaging campaign now)
    // -------------------------------------------------------------------------
    if (mode === 'custom_broadcast') {
      const subject = String(req.body?.subject || '').trim();
      const headline = String(req.body?.headline || '').trim();
      const message = String(req.body?.message || '').trim();
      const ctaLabel = String(req.body?.ctaLabel || 'Open PokéMint Vault').trim();
      const dryRun = Boolean(req.body?.dryRun);

      if (!subject || !headline || !message) {
        return res.status(400).json({
          success: false,
          error: 'Subject, headline, and message are required for a broadcast.',
        });
      }

      const [users, states, solPriceUsd] = await Promise.all([
        listAllUsers(),
        getAllEmailStates(),
        fetchLiveSolPriceUsd(),
      ]);

      const eligible = users.filter((u) =>
        isEligibleMarketingRecipient(u, states[u.profile.id] || emptyEmailState(u.profile.id))
      );

      if (dryRun) {
        return res.status(200).json({
          success: true,
          dryRun: true,
          eligibleCount: eligible.length,
        });
      }

      const batch: { user: CloudUserRecord; email: OutboundEmail }[] = eligible.map((u) => {
        const unsubUrl = buildUnsubscribeUrl(siteUrl, u.profile.id, signEmailPrefsToken(u.profile.id));
        const content = customBroadcastEmail(
          toTemplateUser(u),
          { siteUrl, unsubscribeUrl: unsubUrl, solPriceUsd, now: nowDate },
          { subject, headline, message, ctaLabel }
        );
        return {
          user: u,
          email: {
            to: u.profile.email,
            subject: content.subject,
            html: content.html,
            text: content.text,
            headers: buildMarketingHeaders(unsubUrl),
            tags: [{ name: 'category', value: 'admin_broadcast' }],
          },
        };
      });

      const bulk = await sendBulkEmails(batch.map((b) => b.email));
      const deliveredSet = new Set(bulk.deliveredTo.map((e) => e.toLowerCase()));

      for (const item of batch) {
        if (deliveredSet.has(item.user.profile.email.toLowerCase())) {
          const st = states[item.user.profile.id] || emptyEmailState(item.user.profile.id);
          st.lastSentAt = nowMs;
          st.sent[`broadcast_${todayIso}`] = nowMs;
          st.newslettersSent = (st.newslettersSent || 0) + 1;
          await saveEmailState(st);
        }
      }

      await appendLedgerEntry({
        userId: 'ADMIN',
        username: 'Email Engine',
        type: 'admin_grant',
        amountCoins: 0,
        gateway: 'internal',
        details: `Admin email broadcast "${subject}" dispatched: ${bulk.delivered} delivered, ${bulk.failed} failed.`,
        status: bulk.failed > 0 && bulk.delivered === 0 ? 'failed' : 'completed',
      });

      return res.status(200).json({
        success: true,
        mode: 'custom_broadcast',
        targeted: batch.length,
        delivered: bulk.delivered,
        failed: bulk.failed,
        errors: bulk.errors.slice(0, 5),
      });
    }

    // -------------------------------------------------------------------------
    // AUTOMATED OR MANUAL NEWSLETTER + FOLLOW-UP RUN
    // mode = 'auto' (cron), 'preview' (dry-run), 'newsletter_now', 'followups_now'
    // -------------------------------------------------------------------------
    const dryRun = mode === 'preview' || Boolean(req.body?.dryRun || req.query?.dryRun === 'true');
    const forceNewsletter = Boolean(req.body?.force);
    const forcedEdition =
      req.body?.edition === 'tuesday' || req.body?.edition === 'friday'
        ? (req.body.edition as NewsletterEdition)
        : null;

    const autoEdition: NewsletterEdition | null =
      utcDay === 2 ? 'tuesday' : utcDay === 5 ? 'friday' : null;

    const runNewsletterEdition: NewsletterEdition | null =
      mode === 'newsletter_now'
        ? forcedEdition || (utcDay >= 3 && utcDay <= 6 ? 'friday' : 'tuesday')
        : mode === 'followups_now'
        ? null
        : autoEdition;

    const runFollowUps =
      mode === 'followups_now' || (mode === 'auto' && !runNewsletterEdition) || mode === 'preview';

    const [users, states, solPriceUsd] = await Promise.all([
      listAllUsers(),
      getAllEmailStates(),
      fetchLiveSolPriceUsd(),
    ]);

    const queuedNewsletter: { user: CloudUserRecord; edition: NewsletterEdition; email: OutboundEmail }[] =
      [];
    const queuedFollowUps: { user: CloudUserRecord; key: FollowUpKey; email: OutboundEmail }[] = [];

    for (const user of users) {
      const state = states[user.profile.id] || emptyEmailState(user.profile.id);
      if (!isEligibleMarketingRecipient(user, state)) continue;

      const unsubUrl = buildUnsubscribeUrl(siteUrl, user.profile.id, signEmailPrefsToken(user.profile.id));
      const ctx: TemplateContext = { siteUrl, unsubscribeUrl: unsubUrl, solPriceUsd, now: nowDate };
      const tUser = toTemplateUser(user);

      if (runNewsletterEdition) {
        if (forceNewsletter || state.lastNewsletterDate !== todayIso) {
          const content = newsletterEmail(tUser, ctx, runNewsletterEdition);
          queuedNewsletter.push({
            user,
            edition: runNewsletterEdition,
            email: {
              to: user.profile.email,
              subject: content.subject,
              html: content.html,
              text: content.text,
              headers: buildMarketingHeaders(unsubUrl),
              tags: [{ name: 'category', value: `newsletter_${runNewsletterEdition}` }],
            },
          });
          continue; // Never send both newsletter and follow-up to the same user on the same day
        }
      }

      if (runFollowUps) {
        const dueKey = selectDueFollowUp(user, state, nowMs);
        if (dueKey) {
          const content = buildFollowUpContent(dueKey, tUser, ctx);
          queuedFollowUps.push({
            user,
            key: dueKey,
            email: {
              to: user.profile.email,
              subject: content.subject,
              html: content.html,
              text: content.text,
              headers: buildMarketingHeaders(unsubUrl),
              tags: [{ name: 'category', value: dueKey }],
            },
          });
        }
      }
    }

    if (dryRun) {
      return res.status(200).json({
        success: true,
        dryRun: true,
        todayIso,
        utcDay,
        newsletterEdition: runNewsletterEdition,
        wouldSendNewsletters: queuedNewsletter.length,
        wouldSendFollowUps: queuedFollowUps.length,
        followUpBreakdown: queuedFollowUps.reduce<Record<string, number>>((acc, item) => {
          acc[item.key] = (acc[item.key] || 0) + 1;
          return acc;
        }, {}),
      });
    }

    const newsletterResult = await sendBulkEmails(queuedNewsletter.map((q) => q.email));
    const deliveredNews = new Set(newsletterResult.deliveredTo.map((e) => e.toLowerCase()));
    for (const item of queuedNewsletter) {
      if (deliveredNews.has(item.user.profile.email.toLowerCase())) {
        const st = states[item.user.profile.id] || emptyEmailState(item.user.profile.id);
        st.lastNewsletterDate = todayIso;
        st.lastSentAt = nowMs;
        st.newslettersSent = (st.newslettersSent || 0) + 1;
        st.sent[`newsletter_${item.edition}`] = nowMs;
        await saveEmailState(st);
      }
    }

    const followUpResult = await sendBulkEmails(queuedFollowUps.map((q) => q.email));
    const deliveredFollow = new Set(followUpResult.deliveredTo.map((e) => e.toLowerCase()));
    for (const item of queuedFollowUps) {
      if (deliveredFollow.has(item.user.profile.email.toLowerCase())) {
        const st = states[item.user.profile.id] || emptyEmailState(item.user.profile.id);
        st.lastSentAt = nowMs;
        st.sent[item.key] = nowMs;
        await saveEmailState(st);
      }
    }

    const totalDelivered = newsletterResult.delivered + followUpResult.delivered;
    const totalFailed = newsletterResult.failed + followUpResult.failed;

    if (totalDelivered > 0 || totalFailed > 0 || auth.via === 'admin') {
      await appendLedgerEntry({
        userId: 'SYSTEM',
        username: 'Email Automation',
        type: 'admin_grant',
        amountCoins: 0,
        gateway: 'internal',
        details: `Email engine (${mode}${runNewsletterEdition ? ` · ${runNewsletterEdition}` : ''}): ${newsletterResult.delivered} newsletters + ${followUpResult.delivered} follow-ups delivered${totalFailed ? ` (${totalFailed} failed)` : ''}.`,
        status: totalFailed > 0 && totalDelivered === 0 ? 'failed' : 'completed',
      });
    }

    return res.status(200).json({
      success: true,
      mode,
      todayIso,
      newsletterEdition: runNewsletterEdition,
      newsletters: {
        queued: queuedNewsletter.length,
        delivered: newsletterResult.delivered,
        failed: newsletterResult.failed,
      },
      followUps: {
        queued: queuedFollowUps.length,
        delivered: followUpResult.delivered,
        failed: followUpResult.failed,
      },
      errors: [...newsletterResult.errors, ...followUpResult.errors].slice(0, 5),
    });
  } catch (err: any) {
    console.error('email-cron error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal server error in email automation engine.',
      details: err?.message,
    });
  }
}
