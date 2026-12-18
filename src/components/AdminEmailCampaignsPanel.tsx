import React, { useEffect, useState } from 'react';
import {
  Mail,
  Send,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Copy,
  Calendar,
  Users,
  BellRing,
} from 'lucide-react';
import {
  EmailAutomationStatus,
  fetchEmailAutomationStatus,
  runAdminEmailAction,
} from '../services/adminService';

export const AdminEmailCampaignsPanel: React.FC = () => {
  const [status, setStatus] = useState<EmailAutomationStatus | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(false);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; error?: boolean } | null>(null);

  // Test email sender state
  const [testTo, setTestTo] = useState<string>('');
  const [testTemplate, setTestTemplate] = useState<string>('tuesday');

  // Custom broadcast composer state
  const [bcSubject, setBcSubject] = useState<string>('');
  const [bcHeadline, setBcHeadline] = useState<string>('');
  const [bcMessage, setBcMessage] = useState<string>('');
  const [bcCtaLabel, setBcCtaLabel] = useState<string>('Open PokéMint Vault');

  const refreshStatus = async () => {
    setLoadingStatus(true);
    const res = await fetchEmailAutomationStatus();
    setStatus(res);
    setLoadingStatus(false);
  };

  useEffect(() => {
    refreshStatus();
  }, []);

  const triggerAction = async (label: string, payload: Record<string, any>) => {
    setBusyAction(label);
    setFeedback(null);
    const res = await runAdminEmailAction(payload);
    setBusyAction(null);

    if (!res?.success) {
      setFeedback({
        text: res?.error || 'Email action failed. Check Resend configuration.',
        error: true,
      });
      return;
    }

    if (res.dryRun) {
      setFeedback({
        text: `Dry-Run Preview: ${res.wouldSendNewsletters ?? res.eligibleCount ?? 0} newsletters and ${
          res.wouldSendFollowUps ?? 0
        } smart follow-ups queued right now.`,
      });
    } else if (payload.mode === 'send_test') {
      setFeedback({
        text: `Test "${payload.template}" email delivered to ${payload.to} via ${res.provider}!`,
      });
    } else if (payload.mode === 'custom_broadcast') {
      setFeedback({
        text: `Broadcast dispatched: ${res.delivered} delivered, ${res.failed} failed (targeted ${res.targeted} subscribed trainers).`,
        error: res.delivered === 0 && res.failed > 0,
      });
    } else {
      const newsDelivered = res.newsletters?.delivered ?? 0;
      const followDelivered = res.followUps?.delivered ?? 0;
      const errNote = res.errors?.length ? ` (${res.errors[0]})` : '';
      setFeedback({
        text: `Completed: ${newsDelivered} newsletters + ${followDelivered} follow-ups delivered.${errNote}`,
        error: (res.newsletters?.failed || 0) + (res.followUps?.failed || 0) > 0 && newsDelivered + followDelivered === 0,
      });
    }
    refreshStatus();
  };

  const domainVerified = status?.domainStatus?.status === 'verified';

  return (
    <div className="space-y-6">
      {/* Resend Domain Verification Alert (Shown only when pokeymint.com DKIM is not verified yet) */}
      {status?.domainStatus && !domainVerified && (
        <div className="p-5 rounded-2xl bg-amber-950/60 border border-amber-500/50 space-y-3.5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1 flex-1 min-w-0">
              <div className="text-sm font-black text-amber-200">
                Resend Domain Status: {status.domainStatus.domain} is &ldquo;{status.domainStatus.status}&rdquo; (2 of 3 DNS Records Verified)
              </div>
              <p className="text-xs text-amber-100/85 leading-relaxed">
                Your <code className="font-mono text-emerald-300">send</code> and{' '}
                <code className="font-mono text-emerald-300">rsend</code> CNAME records are{' '}
                <strong className="text-emerald-300">Verified</strong>. Only the{' '}
                <code className="font-mono text-amber-200">resend._domainkey</code> TXT record in
                Namecheap Advanced DNS still holds an older DKIM key — paste the exact value below in
                Namecheap, then click <strong>Re-Verify DNS</strong> to unlock sending from{' '}
                <code className="font-mono text-white">noreply@pokeymint.com</code> to all external
                customer inboxes.
              </p>
            </div>
          </div>

          {Array.isArray(status.domainStatus.records) && status.domainStatus.records.length > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] font-mono">
              {status.domainStatus.records.map((rec) => {
                const ok = rec.status === 'verified';
                return (
                  <div
                    key={`${rec.type}-${rec.name}`}
                    className={`px-3 py-2 rounded-xl border flex items-center justify-between gap-2 ${
                      ok
                        ? 'bg-emerald-950/50 border-emerald-500/40 text-emerald-200'
                        : 'bg-rose-950/50 border-amber-500/50 text-amber-200'
                    }`}
                  >
                    <span className="truncate">
                      <strong>{rec.type}</strong> {rec.name}
                    </span>
                    <span className="font-black uppercase text-[10px] shrink-0">
                      {ok ? '✓ Verified' : '⚠ Update TXT'}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {status.domainStatus.dkimExpected && (
            <div className="space-y-2">
              {status.domainStatus.dkimLiveDns &&
                status.domainStatus.dkimLiveDns !== status.domainStatus.dkimExpected && (
                  <div className="text-[11px] font-mono text-rose-200/90 bg-rose-950/40 border border-rose-500/30 rounded-lg px-3 py-1.5 truncate">
                    Live Namecheap DNS currently returns: {status.domainStatus.dkimLiveDns.slice(0, 64)}...
                  </div>
                )}
              <div className="flex flex-wrap items-center gap-2 bg-slate-950/90 border border-amber-500/30 rounded-xl p-2.5">
                <input
                  type="text"
                  readOnly
                  value={status.domainStatus.dkimExpected}
                  className="flex-1 min-w-[180px] bg-transparent text-[11px] font-mono text-amber-200 focus:outline-none select-all"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText('resend._domainkey');
                    setFeedback({ text: 'Copied Host "resend._domainkey" to clipboard!' });
                  }}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-200 border border-amber-500/30 text-xs font-bold flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Host</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(status.domainStatus?.dkimExpected || '');
                    setFeedback({ text: 'Copied Resend DKIM TXT value to clipboard!' });
                  }}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 text-slate-950 text-xs font-black flex items-center gap-1 shrink-0 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy TXT Value</span>
                </button>
                <button
                  type="button"
                  disabled={Boolean(busyAction)}
                  onClick={async () => {
                    setBusyAction('verify_domain');
                    setFeedback(null);
                    const res = await runAdminEmailAction({ mode: 'verify_domain' });
                    setBusyAction(null);
                    const st = res?.domainStatus?.status || 'pending';
                    setFeedback({
                      text:
                        st === 'verified'
                          ? 'pokeymint.com is now VERIFIED in Resend! All external customer emails are active.'
                          : `Resend verification triggered (current status: "${st}"). Allow 1–2 minutes after saving the Namecheap TXT record and click again.`,
                      error: st === 'failed',
                    });
                    refreshStatus();
                  }}
                  className="px-3 py-1.5 rounded-lg bg-[#14F195] text-slate-950 text-xs font-black flex items-center gap-1 shrink-0 cursor-pointer disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${busyAction === 'verify_domain' ? 'animate-spin' : ''}`}
                  />
                  <span>Re-Verify DNS</span>
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div
          className={`p-4 rounded-xl border flex items-start gap-3 text-xs font-semibold ${
            feedback.error
              ? 'bg-rose-950/60 border-rose-500/50 text-rose-200'
              : 'bg-emerald-950/60 border-[#14F195]/40 text-emerald-200'
          }`}
        >
          {feedback.error ? (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-[#14F195] shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Top Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-400">Email Provider</span>
            <Mail className="w-4 h-4 text-[#14F195]" />
          </div>
          <div className="text-lg font-black text-white uppercase">
            {status?.provider?.configured ? status.provider.provider : 'Not Configured'}
          </div>
          <div className="text-xs text-slate-400 font-mono truncate">
            {status?.provider?.fromAddress || 'PokéMint <noreply@pokeymint.com>'}
          </div>
          <div className="text-[11px]">
            Domain:{' '}
            <span
              className={`font-bold uppercase ${
                domainVerified ? 'text-[#14F195]' : 'text-amber-300'
              }`}
            >
              {status?.domainStatus?.status || 'Checking...'}
            </span>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-400">
              Twice-Weekly Schedule
            </span>
            <Calendar className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-base font-black text-white">Tuesday &amp; Friday Drops</div>
          <div className="text-xs text-slate-400">
            Tue Vault Report + Fri Night Rips (10:00 AM CST / 16:00 UTC)
          </div>
          <div className="text-[11px] text-[#CCFF00] font-mono">
            Next: {status?.schedule?.nextNewsletter || 'Tuesday 16:00 UTC'}
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase text-slate-400">Subscribed Audience</span>
            <Users className="w-4 h-4 text-[#CCFF00]" />
          </div>
          <div className="text-2xl font-black text-white font-mono">
            {status?.audience?.eligibleSubscribed ?? 0}
            <span className="text-xs text-slate-400 font-sans font-normal ml-2">
              subscribed ({status?.audience?.unsubscribed ?? 0} opted out)
            </span>
          </div>
          <div className="text-xs text-slate-400">
            Smart follow-ups ready:{' '}
            <strong className="text-amber-300 font-mono">
              {Object.values(status?.audience?.dueFollowUps || {}).reduce((a, b) => a + b, 0)}
            </strong>
          </div>
        </div>
      </div>

      {/* Lifecycle & Twice-Weekly Flow Reference + Manual Controls */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-black text-white flex items-center gap-2">
              <BellRing className="w-4 h-4 text-amber-400" />
              <span>Automated Full Email Flow &amp; One-Click Triggers</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Runs automatically via Vercel Cron every day at 16:00 UTC (10:00 AM CST) with a 48h
              per-user cooldown and 1-click unsubscribe headers.
            </p>
          </div>
          <button
            type="button"
            onClick={refreshStatus}
            disabled={loadingStatus}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 self-start cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loadingStatus ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
          {[
            {
              title: '1. Instant Welcome + Free Pack',
              desc: 'Sent automatically on registration with Free Welcome Pack CTA.',
            },
            {
              title: '2. Password Reset + Security Alerts',
              desc: '6-digit code + 1-click reset link (15m TTL) + change confirmations.',
            },
            {
              title: '3. On-Chain SOL Deposit Receipt',
              desc: 'Sent immediately when Solana Mainnet deposit credits PokéCoins.',
            },
            {
              title: '4. Tuesday Vault Report (Weekly #1)',
              desc: 'Rotating featured pack spotlight, chase cards, collector tip & live SOL rate.',
            },
            {
              title: '5. Friday Night Rips (Weekly #2)',
              desc: 'Weekend grail pick, pack soundtrack callout & +5% to +30% SOL bonus ladder.',
            },
            {
              title: '6. Smart Follow-Ups When Needed',
              desc: 'Day 1/5 Unopened Free Pack · Day 3 First SOL Top-Up · Day 7 $750K Showcase · Low Balance · 14d Win-Back.',
            },
          ].map((f) => (
            <div
              key={f.title}
              className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-1"
            >
              <div className="font-bold text-amber-300">{f.title}</div>
              <div className="text-slate-400 leading-relaxed">{f.desc}</div>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-slate-800">
          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() => triggerAction('preview', { mode: 'preview' })}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-white cursor-pointer disabled:opacity-50"
          >
            {busyAction === 'preview' ? 'Checking...' : 'Preview Queue (Dry Run)'}
          </button>

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() =>
              triggerAction('tue', { mode: 'newsletter_now', edition: 'tuesday', force: true })
            }
            className="px-4 py-2.5 rounded-xl bg-[#CCFF00] hover:brightness-110 text-slate-950 text-xs font-black uppercase cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
          >
            <Send className="w-3.5 h-3.5" />
            <span>
              {busyAction === 'tue' ? 'Sending...' : 'Send Tuesday Vault Report Now'}
            </span>
          </button>

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() =>
              triggerAction('fri', { mode: 'newsletter_now', edition: 'friday', force: true })
            }
            className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black uppercase cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>{busyAction === 'fri' ? 'Sending...' : 'Send Friday Night Rips Now'}</span>
          </button>

          <button
            type="button"
            disabled={Boolean(busyAction)}
            onClick={() => triggerAction('followups', { mode: 'followups_now' })}
            className="px-4 py-2.5 rounded-xl bg-[#14F195]/20 hover:bg-[#14F195]/30 border border-[#14F195]/40 text-[#14F195] text-xs font-black uppercase cursor-pointer disabled:opacity-50"
          >
            {busyAction === 'followups' ? 'Running...' : 'Run Due Follow-Ups Now'}
          </button>
        </div>
      </div>

      {/* Two-Column: Send Test Email + Custom Broadcast Composer */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Send Any Template Test */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            triggerAction('test', {
              mode: 'send_test',
              to: testTo,
              template: testTemplate,
            });
          }}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4"
        >
          <div>
            <h3 className="text-base font-black text-white">Send Test Email Preview</h3>
            <p className="text-xs text-slate-400">
              Preview any of the 9 automated PokéMint email templates in your own inbox.
            </p>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300">Template</label>
            <select
              value={testTemplate}
              onChange={(e) => setTestTemplate(e.target.value)}
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
            >
              <option value="tuesday">Weekly #1 — Tuesday Vault Report</option>
              <option value="friday">Weekly #2 — Friday Night Rips</option>
              <option value="welcome">Lifecycle — Instant Welcome + Free Pack</option>
              <option value="free_pack">Follow-Up — Free Pack Still Sealed</option>
              <option value="first_deposit">Follow-Up — First SOL Top-Up &amp; Bonus Ladder</option>
              <option value="sovereign">Follow-Up — Inside the $750,000 Sovereign Vault</option>
              <option value="low_balance">Follow-Up — Low Coin Balance Reload</option>
              <option value="winback">Follow-Up — 14-Day Dormant Win-Back</option>
              <option value="deposit_receipt">Transactional — Verified SOL Deposit Receipt</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-300">Recipient Email</label>
            <input
              type="email"
              required
              value={testTo}
              onChange={(e) => setTestTo(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-400"
            />
          </div>

          <button
            type="submit"
            disabled={Boolean(busyAction)}
            className="w-full py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {busyAction === 'test' ? 'Delivering Test Email...' : 'Send Test Email'}
          </button>
        </form>

        {/* Custom Engaging Broadcast */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            triggerAction('broadcast', {
              mode: 'custom_broadcast',
              subject: bcSubject,
              headline: bcHeadline,
              message: bcMessage,
              ctaLabel: bcCtaLabel,
            });
          }}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-3.5"
        >
          <div>
            <h3 className="text-base font-black text-white">Send Custom Vault Broadcast</h3>
            <p className="text-xs text-slate-400">
              Send a branded dark-obsidian announcement to all subscribed trainers (skips opted-out
              users automatically).
            </p>
          </div>

          <input
            type="text"
            required
            value={bcSubject}
            onChange={(e) => setBcSubject(e.target.value)}
            placeholder="Email Subject (e.g. Weekend Grail Drop Live in the $750,000 Vault 🔥)"
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
          />

          <input
            type="text"
            required
            value={bcHeadline}
            onChange={(e) => setBcHeadline(e.target.value)}
            placeholder="Hero Headline inside email"
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
          />

          <textarea
            rows={3}
            required
            value={bcMessage}
            onChange={(e) => setBcMessage(e.target.value)}
            placeholder="Write your message to trainers..."
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
          />

          <input
            type="text"
            value={bcCtaLabel}
            onChange={(e) => setBcCtaLabel(e.target.value)}
            placeholder="Button Label (e.g. Open PokéMint Vault)"
            className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-400"
          />

          <button
            type="submit"
            disabled={Boolean(busyAction)}
            className="w-full py-2.5 rounded-xl bg-[#CCFF00] hover:brightness-110 text-slate-950 text-xs font-black uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {busyAction === 'broadcast'
              ? 'Sending Broadcast...'
              : `Send Broadcast to ${status?.audience?.eligibleSubscribed ?? 0} Subscribed Trainers`}
          </button>
        </form>
      </div>
    </div>
  );
};
