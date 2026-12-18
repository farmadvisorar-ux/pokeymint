/**
 * PokéMint Email Gateway & Communications Engine
 * Domain: pokeymint.com
 * Handles automated transactional emails, support inquiries, and outbox ledger.
 */

export const SUPPORT_EMAIL = 'support@pokeymint.com';
export const ADMIN_EMAIL = 'admin@pokeymint.com';
export const NOREPLY_EMAIL = 'noreply@pokeymint.com';

export interface OutgoingEmail {
  id: string;
  from: string;
  to: string;
  subject: string;
  category: 'welcome' | 'deposit' | 'shipping' | 'support' | 'notification';
  bodyText: string;
  bodyHtml: string;
  status: 'sent' | 'delivered' | 'pending';
  sentAt: number;
}

const EMAIL_OUTBOX_STORAGE_KEY = 'pokemint_email_outbox_v1';

export function getEmailOutbox(): OutgoingEmail[] {
  try {
    const raw = localStorage.getItem(EMAIL_OUTBOX_STORAGE_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (err) {
    console.warn('Failed to load email outbox:', err);
  }
  return [];
}

export function saveEmailToOutbox(email: OutgoingEmail): void {
  try {
    const outbox = getEmailOutbox();
    const updated = [email, ...outbox].slice(0, 200); // retain last 200 emails
    localStorage.setItem(EMAIL_OUTBOX_STORAGE_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('pokemint_email_dispatched', { detail: email }));
  } catch (err) {
    console.warn('Failed to save email to outbox:', err);
  }
}

/**
 * Send welcome email when user signs up on pokeymint.com
 */
export function sendWelcomeEmail(toEmail: string, username: string): OutgoingEmail {
  const subject = `Welcome to PokéMint, Trainer ${username}! Your 1 Free Pack is Ready!`;
  const bodyText = `
Welcome to PokéMint!

Hi ${username},

Thank you for joining PokéMint at pokeymint.com. Your account has been registered, and your 1 complimentary Free Starter Pack (worth up to $7.45 USD) has been unlocked.

Quick Account Details:
- Trainer Username: ${username}
- Registered Email: ${toEmail}
- Official Platform: https://pokeymint.com
- Support Contact: ${SUPPORT_EMAIL}

Rip your pack now, stash your hits in your digital Vault, or take advantage of our guaranteed 100% instant coin buyback!

Best regards,
The PokéMint Team
https://pokeymint.com
  `.trim();

  const bodyHtml = `
<div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #08090D; color: #FFFFFF; padding: 32px; border-radius: 16px; max-width: 580px; margin: 0 auto; border: 1px solid #232738;">
  <div style="text-align: center; margin-bottom: 24px;">
    <h1 style="color: #FFFFFF; font-size: 26px; font-weight: 900; margin: 0; text-transform: uppercase;">
      POKÉ<span style="color: #CCFF00;">MINT</span>
    </h1>
    <p style="color: #94A3B8; font-size: 13px; margin-top: 4px;">Digital Pokémon TCG Pack Rips &amp; Card Vault</p>
  </div>
  <div style="background-color: #12141D; border: 1px solid #1E2230; padding: 24px; border-radius: 12px; margin-bottom: 24px;">
    <h2 style="color: #CCFF00; font-size: 18px; margin-top: 0;">🎉 Welcome Trainer ${username}!</h2>
    <p style="color: #E2E8F0; font-size: 14px; line-height: 1.6;">
      Your account at <strong>pokeymint.com</strong> is active. You have <strong>1 Free Welcome Starter Pack</strong> waiting for you!
    </p>
    <div style="text-align: center; margin: 24px 0;">
      <a href="https://pokeymint.com" style="background-color: #CCFF00; color: #000000; padding: 12px 28px; text-decoration: none; font-weight: 900; border-radius: 8px; font-size: 13px; text-transform: uppercase; display: inline-block;">
        Rip Your 1 Free Pack Now
      </a>
    </div>
  </div>
  <p style="color: #64748B; font-size: 12px; text-align: center; margin: 0;">
    Need help? Contact our support desk anytime at <a href="mailto:${SUPPORT_EMAIL}" style="color: #CCFF00;">${SUPPORT_EMAIL}</a>.
  </p>
</div>
  `.trim();

  const emailRecord: OutgoingEmail = {
    id: `em-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    from: NOREPLY_EMAIL,
    to: toEmail,
    subject,
    category: 'welcome',
    bodyText,
    bodyHtml,
    status: 'sent',
    sentAt: Date.now(),
  };

  saveEmailToOutbox(emailRecord);
  return emailRecord;
}

/**
 * Send receipt when a deposit is credited
 */
export function sendDepositReceiptEmail(
  toEmail: string,
  username: string,
  coins: number,
  cryptoType: string,
  txHash: string
): OutgoingEmail {
  const subject = `Deposit Confirmed: +${coins.toLocaleString()} PokéCoins Credited (${cryptoType})`;
  const bodyText = `
Hi ${username},

Your deposit of ${cryptoType} has been confirmed. ${coins.toLocaleString()} PokéCoins have been credited to your balance!

Transaction Details:
- Trainer: ${username}
- Coins Credited: +${coins.toLocaleString()}
- Currency: ${cryptoType}
- Transaction Hash: ${txHash}
- Date: ${new Date().toUTCString()}

Ready to rip? Visit https://pokeymint.com to explore high-roller boosters and vintage grails.

Support: ${SUPPORT_EMAIL}
  `.trim();

  const bodyHtml = `
<div style="font-family: -apple-system, sans-serif; background-color: #08090D; color: #FFFFFF; padding: 30px; border-radius: 14px; max-width: 540px; margin: 0 auto; border: 1px solid #242838;">
  <h2 style="color: #CCFF00; margin-top: 0;">💰 Deposit Confirmed!</h2>
  <p style="color: #CBD5E1; font-size: 14px;">+${coins.toLocaleString()} PokéCoins have been added to your balance.</p>
  <div style="background-color: #12141D; padding: 16px; border-radius: 8px; font-family: monospace; font-size: 12px; color: #94A3B8; margin: 20px 0;">
    <div><strong>Currency:</strong> ${cryptoType}</div>
    <div style="margin-top: 6px;"><strong>Tx Hash:</strong> ${txHash.substring(0, 16)}...</div>
  </div>
  <a href="https://pokeymint.com" style="background-color: #CCFF00; color: #000; padding: 10px 20px; font-weight: bold; border-radius: 6px; text-decoration: none; font-size: 12px;">Go to Packs</a>
</div>
  `.trim();

  const emailRecord: OutgoingEmail = {
    id: `em-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    from: NOREPLY_EMAIL,
    to: toEmail,
    subject,
    category: 'deposit',
    bodyText,
    bodyHtml,
    status: 'sent',
    sentAt: Date.now(),
  };

  saveEmailToOutbox(emailRecord);
  return emailRecord;
}

/**
 * Submit user support inquiry / contact message (delivers real email via /api/email-prefs + logs to Cloud Ledger)
 */
export async function submitSupportInquiryToCloud(params: {
  senderEmail: string;
  senderName: string;
  category: string;
  subject: string;
  message: string;
  userId?: string;
}): Promise<{
  success: boolean;
  ticketId?: string;
  delivered?: boolean;
  error?: string;
  record?: OutgoingEmail;
}> {
  const localRecord = sendSupportInquiry(params);
  try {
    const res = await fetch('/api/email-prefs', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'support_ticket',
        ...params,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data?.success) {
      return {
        success: false,
        error: data?.error || 'Could not dispatch support message. Please try again.',
        record: localRecord,
      };
    }
    return {
      success: true,
      ticketId: data.ticketId,
      delivered: Boolean(data.delivered),
      record: localRecord,
    };
  } catch {
    return {
      success: true,
      delivered: false,
      record: localRecord,
    };
  }
}

/**
 * Local outbox record for user support inquiry
 */
export function sendSupportInquiry(params: {
  senderEmail: string;
  senderName: string;
  category: string;
  subject: string;
  message: string;
}): OutgoingEmail {
  const subject = `[Support Request: ${params.category.toUpperCase()}] ${params.subject}`;
  const bodyText = `
New inquiry submitted via pokeymint.com contact desk:

From: ${params.senderName} <${params.senderEmail}>
Category: ${params.category}
Subject: ${params.subject}
Submitted At: ${new Date().toUTCString()}

Message:
${params.message}

---
Recipient: ${SUPPORT_EMAIL}
  `.trim();

  const bodyHtml = `
<div style="font-family: sans-serif; background-color: #0E1017; color: #FFF; padding: 24px; border-radius: 12px; max-width: 560px; border: 1px solid #232738;">
  <h3 style="color: #CCFF00; margin-top: 0;">Support Ticket Received</h3>
  <p><strong>From:</strong> ${params.senderName} (&lt;${params.senderEmail}&gt;)</p>
  <p><strong>Category:</strong> ${params.category}</p>
  <p><strong>Subject:</strong> ${params.subject}</p>
  <div style="background-color: #161922; padding: 16px; border-radius: 8px; margin: 16px 0; font-size: 13px; line-height: 1.6;">
    ${params.message.replace(/\n/g, '<br/>')}
  </div>
  <p style="color: #64748B; font-size: 11px;">pokeymint.com Help Desk</p>
</div>
  `.trim();

  const emailRecord: OutgoingEmail = {
    id: `em-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
    from: params.senderEmail,
    to: SUPPORT_EMAIL,
    subject,
    category: 'support',
    bodyText,
    bodyHtml,
    status: 'delivered',
    sentAt: Date.now(),
  };

  saveEmailToOutbox(emailRecord);
  return emailRecord;
}
