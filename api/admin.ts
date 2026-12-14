import crypto from 'node:crypto';
import {
  VercelRequest,
  VercelResponse,
  setCorsHeaders,
  ADMIN_MASTER_PASSKEY,
  getStorageStatus,
  getPlatformSettings,
  savePlatformSettings,
  listAllUsers,
  getUserById,
  getUserByEmail,
  saveUserRecord,
  updateUserEmailIndex,
  hashPassword,
  hashResetSecret,
  savePasswordResetToken,
  getLedgerEntries,
  appendLedgerEntry,
  clearLedgerEntries,
  getAllEmailStates,
  deleteUserRecord,
} from './_db.js';
import { isValidSolanaAddress, fetchLiveSolPriceUsd } from './_solana.js';
import { sendPasswordResetEmail, getEmailProviderStatus } from './_email.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  const providedPasskey = String(
    req.headers?.['x-admin-passkey'] || req.body?.adminPasskey || ''
  ).trim();

  if (providedPasskey !== ADMIN_MASTER_PASSKEY) {
    return res.status(401).json({
      success: false,
      error: 'Unauthorized: Valid Admin Master Passkey required.',
    });
  }

  try {
    if (req.method === 'GET') {
      const [settings, records, ledger, solPriceUsd, emailStates] = await Promise.all([
        getPlatformSettings(),
        listAllUsers(),
        getLedgerEntries(),
        fetchLiveSolPriceUsd(),
        getAllEmailStates(),
      ]);

      const users = records.map((r) => ({
        profile: r.profile,
        wallet: r.wallet,
        vaultCardCount: r.vaultCardCount || (Array.isArray(r.vault) ? r.vault.length : 0),
        totalTcgFundsUsd: r.totalTcgFundsUsd || 0,
        emailUnsubscribed: Boolean(emailStates[r.profile.id]?.unsubscribed),
        lastEmailSentAt: emailStates[r.profile.id]?.lastSentAt || null,
        newslettersSent: emailStates[r.profile.id]?.newslettersSent || 0,
      }));

      const nonAdminUsers = records.filter((r) => r.profile.role !== 'admin');
      const unsubscribedCount = nonAdminUsers.filter(
        (r) => Boolean(emailStates[r.profile.id]?.unsubscribed)
      ).length;
      const totalNewslettersSent = Object.values(emailStates).reduce(
        (sum, s) => sum + (s.newslettersSent || 0),
        0
      );

      return res.status(200).json({
        success: true,
        storageStatus: getStorageStatus(),
        emailStatus: getEmailProviderStatus(),
        emailSummary: {
          subscribedCount: Math.max(0, nonAdminUsers.length - unsubscribedCount),
          unsubscribedCount,
          totalNewslettersSent,
        },
        solPriceUsd,
        settings,
        users,
        ledger,
      });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed.' });
    }

    const { action } = req.body || {};

    if (action === 'adjust_coins') {
      const { userId, deltaCoins, reason, operator } = req.body;
      const user = await getUserById(String(userId));
      if (!user) {
        return res.status(404).json({ success: false, error: 'Target user not found in cloud DB.' });
      }

      const delta = Number(deltaCoins) || 0;
      const newCoins = Math.max(0, (user.wallet.coins || 0) + delta);
      user.wallet.coins = newCoins;
      await saveUserRecord(user);

      const ledgerEntry = await appendLedgerEntry({
        userId: user.profile.id,
        username: user.profile.username,
        type: 'admin_grant',
        amountCoins: delta,
        gateway: 'internal',
        details: `Admin (${operator || 'PlatformAdmin'}) adjustment: ${delta > 0 ? '+' : ''}${delta.toLocaleString()} PokéCoins. Reason: "${reason || 'Admin adjustment'}"`,
        status: 'completed',
      });

      return res.status(200).json({
        success: true,
        newCoins,
        wallet: user.wallet,
        ledgerEntry,
      });
    }

    if (action === 'save_settings') {
      const { settings } = req.body || {};
      if (settings?.solTreasuryAddress && !isValidSolanaAddress(settings.solTreasuryAddress)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid Solana Mainnet wallet address. Must be a 32–44 character Base58 public key.',
        });
      }

      const updated = await savePlatformSettings(settings || {});
      await appendLedgerEntry({
        userId: 'ADMIN',
        username: 'Platform Admin',
        type: 'admin_grant',
        amountCoins: 0,
        gateway: 'crypto',
        details: `Updated platform economy & SOL Treasury Receiving Wallet (${updated.solTreasuryAddress}).`,
        status: 'completed',
      });

      return res.status(200).json({
        success: true,
        settings: updated,
      });
    }

    if (action === 'clear_ledger') {
      await clearLedgerEntries();
      return res.status(200).json({ success: true });
    }

    if (action === 'admin_generate_reset_code') {
      const { userId } = req.body || {};
      const user = await getUserById(String(userId || ''));
      if (!user) {
        return res.status(404).json({ success: false, error: 'Target user not found in cloud DB.' });
      }

      const rawCode = String(crypto.randomInt(100000, 999999));
      const rawToken = crypto.randomBytes(24).toString('hex');
      const now = Date.now();
      const expiresAt = now + 15 * 60 * 1000;

      await savePasswordResetToken({
        email: user.profile.email.toLowerCase(),
        userId: user.profile.id,
        username: user.profile.username,
        codeHash: hashResetSecret(rawCode),
        tokenHash: hashResetSecret(rawToken),
        createdAt: now,
        expiresAt,
        attempts: 0,
      });

      const resetLink = `https://pokeymint.com/?reset_token=${encodeURIComponent(
        rawToken
      )}&email=${encodeURIComponent(user.profile.email)}`;

      const mailRes = await sendPasswordResetEmail({
        to: user.profile.email,
        username: user.profile.username,
        code: rawCode,
        token: rawToken,
        originUrl: 'https://pokeymint.com',
      });

      await appendLedgerEntry({
        userId: user.profile.id,
        username: user.profile.username,
        type: 'admin_grant',
        amountCoins: 0,
        gateway: 'internal',
        details: `Admin generated 15-min password recovery code for ${user.profile.email}${mailRes.delivered ? ' (email delivered)' : ''}.`,
        status: 'completed',
      });

      return res.status(200).json({
        success: true,
        code: rawCode,
        resetLink,
        emailSent: mailRes.delivered,
        expiresInMinutes: 15,
      });
    }

    if (action === 'admin_set_password') {
      const { userId, newPassword } = req.body || {};
      const cleanPass = String(newPassword || '');
      if (cleanPass.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'New password must be at least 6 characters.',
        });
      }

      const user = await getUserById(String(userId || ''));
      if (!user) {
        return res.status(404).json({ success: false, error: 'Target user not found in cloud DB.' });
      }

      user.passwordHash = hashPassword(cleanPass);
      await saveUserRecord(user);

      await appendLedgerEntry({
        userId: user.profile.id,
        username: user.profile.username,
        type: 'admin_grant',
        amountCoins: 0,
        gateway: 'internal',
        details: `Admin directly reset password for ${user.profile.email}.`,
        status: 'completed',
      });

      return res.status(200).json({
        success: true,
        message: `Password updated for ${user.profile.username}.`,
      });
    }

    if (action === 'admin_update_email') {
      const { userId, newEmail } = req.body || {};
      const cleanNewEmail = String(newEmail || '').trim().toLowerCase();
      if (!cleanNewEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanNewEmail)) {
        return res.status(400).json({
          success: false,
          error: 'Please enter a valid new email address.',
        });
      }

      const user = await getUserById(String(userId || ''));
      if (!user) {
        return res.status(404).json({ success: false, error: 'Target user not found in cloud DB.' });
      }

      const conflict = await getUserByEmail(cleanNewEmail);
      if (conflict && conflict.profile.id !== user.profile.id) {
        return res.status(409).json({
          success: false,
          error: 'That email address is already used by another account.',
        });
      }

      const oldEmail = user.profile.email.toLowerCase();
      user.profile.email = cleanNewEmail;
      await updateUserEmailIndex(oldEmail, cleanNewEmail, user.profile.id);
      await saveUserRecord(user);

      await appendLedgerEntry({
        userId: user.profile.id,
        username: user.profile.username,
        type: 'admin_grant',
        amountCoins: 0,
        gateway: 'internal',
        details: `Admin updated account email from ${oldEmail} to ${cleanNewEmail}.`,
        status: 'completed',
      });

      return res.status(200).json({
        success: true,
        profile: user.profile,
        message: `Email changed to ${cleanNewEmail}.`,
      });
    }

    if (action === 'admin_delete_user') {
      const { userId } = req.body || {};
      const cleanId = String(userId || '').trim();
      if (!cleanId || cleanId === 'ADM-001') {
        return res.status(400).json({
          success: false,
          error: 'Valid non-admin userId is required.',
        });
      }
      const deleted = await deleteUserRecord(cleanId);
      if (!deleted) {
        return res.status(404).json({ success: false, error: 'User not found.' });
      }
      return res.status(200).json({
        success: true,
        message: `Deleted user ${cleanId}.`,
      });
    }

    return res.status(400).json({ success: false, error: `Unknown admin action: ${action}` });
  } catch (err: any) {
    console.error('Admin API error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal server error in Admin API.',
      details: err?.message,
    });
  }
}
