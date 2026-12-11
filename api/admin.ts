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
  saveUserRecord,
  getLedgerEntries,
  appendLedgerEntry,
  clearLedgerEntries,
} from './_db.js';
import { isValidSolanaAddress, fetchLiveSolPriceUsd } from './_solana.js';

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
      const [settings, records, ledger, solPriceUsd] = await Promise.all([
        getPlatformSettings(),
        listAllUsers(),
        getLedgerEntries(),
        fetchLiveSolPriceUsd(),
      ]);

      const users = records.map((r) => ({
        profile: r.profile,
        wallet: r.wallet,
        vaultCardCount: r.vaultCardCount || (Array.isArray(r.vault) ? r.vault.length : 0),
        totalTcgFundsUsd: r.totalTcgFundsUsd || 0,
      }));

      return res.status(200).json({
        success: true,
        storageStatus: getStorageStatus(),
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
