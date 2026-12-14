import {
  VercelRequest,
  VercelResponse,
  setCorsHeaders,
  getUserByEmail,
  saveUserRecord,
  appendLedgerEntry,
  hashPassword,
  signUserToken,
  CloudUserProfile,
  CloudUserWallet,
  CloudUserRecord,
  listAllUsers,
  getEmailState,
  saveEmailState,
} from './_db.js';
import { sendTransactionalEmail } from './_email.js';
import { welcomeEmail } from './_emailTemplates.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  try {
    const { id, email, password, username } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({ success: false, error: 'A valid email address is required.' });
    }

    if (!password || String(password).length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters.',
      });
    }

    const existing = await getUserByEmail(cleanEmail);
    if (existing) {
      return res.status(409).json({
        success: false,
        error: 'An account with this email already exists. Please log in.',
      });
    }

    const randomDigits = Math.floor(10000 + Math.random() * 90000);
    const cleanUsername = String(username || '').trim() || cleanEmail.split('@')[0];

    const profile: CloudUserProfile = {
      id: id && String(id).startsWith('TRN-') ? String(id) : `TRN-${randomDigits}`,
      email: cleanEmail,
      username: cleanUsername,
      avatarSeed: cleanUsername.toLowerCase().replace(/[^a-z0-9]/g, '') || 'trainer',
      createdAt: Date.now(),
      role: cleanEmail === 'admin@pokeymint.com' ? 'admin' : 'trainer',
      hasClaimedFreePack: false,
    };

    const wallet: CloudUserWallet = {
      coins: 0,
      totalDepositedUsd: 0,
      totalCoinsSpent: 0,
      totalCoinsReclaimed: 0,
      packsOpened: 0,
      liquidTcgFundsUsd: 0,
    };

    const record: CloudUserRecord = {
      profile,
      passwordHash: hashPassword(String(password)),
      wallet,
      vault: [],
      vaultCardCount: 0,
      totalTcgFundsUsd: 0,
      updatedAt: Date.now(),
    };

    await saveUserRecord(record);

    await appendLedgerEntry({
      userId: profile.id,
      username: profile.username,
      type: 'signup',
      amountCoins: 0,
      gateway: 'internal',
      details: `New trainer registered: ${profile.username} (${profile.email}) — 1 Free Welcome Pack unlocked.`,
      status: 'completed',
    });

    const allUsers = await listAllUsers();
    const token = signUserToken(profile.id, profile.email);

    // Send branded Welcome Email (awaited so Vercel doesn't kill the lambda early, never blocks signup)
    let welcomeEmailSent = false;
    try {
      const siteUrl = (process.env.PUBLIC_SITE_URL || 'https://pokeymint.com').replace(/\/$/, '');
      const content = welcomeEmail(
        {
          username: profile.username,
          email: profile.email,
          coins: wallet.coins,
          packsOpened: wallet.packsOpened,
          vaultCardCount: 0,
          totalDepositedUsd: 0,
          hasClaimedFreePack: false,
        },
        { siteUrl }
      );
      const mailRes = await sendTransactionalEmail({
        to: profile.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        tags: [{ name: 'category', value: 'welcome' }],
      });
      welcomeEmailSent = mailRes.delivered;
      if (mailRes.delivered) {
        const emailState = await getEmailState(profile.id);
        const now = Date.now();
        emailState.sent.welcome = now;
        emailState.lastSentAt = now;
        await saveEmailState(emailState);
      }
    } catch (mailErr) {
      console.warn('Welcome email send skipped:', mailErr);
    }

    return res.status(200).json({
      success: true,
      profile,
      wallet,
      vault: [],
      token,
      totalCount: allUsers.length,
      welcomeEmailSent,
    });
  } catch (err: any) {
    console.error('Registration handler error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal server error during registration.',
      details: err?.message,
    });
  }
}
