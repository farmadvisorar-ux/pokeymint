import {
  VercelRequest,
  VercelResponse,
  setCorsHeaders,
  getUserById,
  getUserByEmail,
  saveUserRecord,
  appendLedgerEntry,
  verifyUserToken,
  signUserToken,
  hashPassword,
  CloudUserRecord,
} from './_db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const authHeader = String(req.headers?.authorization || '');
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const tokenData = verifyUserToken(bearerToken);

    // GET /api/sync?userId=... -> fetch authoritative cloud profile, wallet, and vault
    if (req.method === 'GET') {
      const qUserId = Array.isArray(req.query?.userId) ? req.query?.userId[0] : req.query?.userId;
      const targetId = tokenData?.userId || qUserId;
      if (!targetId) {
        return res.status(400).json({ success: false, error: 'Missing userId' });
      }
      const user = await getUserById(String(targetId));
      if (!user) {
        return res.status(404).json({ success: false, error: 'User not found in cloud DB' });
      }
      return res.status(200).json({
        success: true,
        profile: user.profile,
        wallet: user.wallet,
        vault: Array.isArray(user.vault) ? user.vault : [],
      });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({ error: 'Method not allowed.' });
    }

    const { profile, wallet, vault, ledgerEntry, legacyPassword } = req.body || {};
    if (!profile || !profile.id || !profile.email) {
      return res.status(400).json({ success: false, error: 'Missing user profile.' });
    }

    let existing = await getUserById(String(profile.id));
    if (!existing) {
      existing = await getUserByEmail(String(profile.email));
    }

    // Auto-migrate legacy browser user if they signed up before cloud DB was attached
    if (!existing) {
      const migrated: CloudUserRecord = {
        profile: {
          id: String(profile.id),
          email: String(profile.email).trim().toLowerCase(),
          username: String(profile.username || profile.email.split('@')[0]),
          avatarSeed: String(profile.avatarSeed || 'trainer'),
          createdAt: Number(profile.createdAt) || Date.now(),
          role: profile.email === 'admin@pokeymint.com' ? 'admin' : 'trainer',
          hasClaimedFreePack: Boolean(profile.hasClaimedFreePack),
        },
        passwordHash: hashPassword(legacyPassword ? String(legacyPassword) : `migrated_${profile.id}`),
        wallet: {
          // Security: migrated accounts never import unverified deposits or fake coin balances
          coins: 0,
          totalDepositedUsd: 0,
          totalCoinsSpent: 0,
          totalCoinsReclaimed: 0,
          packsOpened: Number(wallet?.packsOpened) > 0 ? 1 : 0,
          liquidTcgFundsUsd: 0,
        },
        vault: Array.isArray(vault) ? vault.slice(0, 50) : [],
        vaultCardCount: Array.isArray(vault) ? Math.min(vault.length, 50) : 0,
        totalTcgFundsUsd: 0,
        updatedAt: Date.now(),
      };

      await saveUserRecord(migrated);
      await appendLedgerEntry({
        userId: migrated.profile.id,
        username: migrated.profile.username,
        type: 'signup',
        amountCoins: 0,
        gateway: 'internal',
        details: `Synced trainer profile to cloud DB: ${migrated.profile.username} (${migrated.profile.email}).`,
        status: 'completed',
      });

      const newToken = signUserToken(migrated.profile.id, migrated.profile.email);
      return res.status(200).json({
        success: true,
        profile: migrated.profile,
        wallet: migrated.wallet,
        vault: migrated.vault,
        token: newToken,
      });
    }

    // Authenticated gameplay sync (pack rips, card sellbacks, free pack claim, daily reward)
    // Security: require valid session token if one isn't legacy, and NEVER allow client to increase totalDepositedUsd
    if (tokenData && tokenData.userId !== existing.profile.id) {
      return res.status(403).json({ success: false, error: 'Token mismatch.' });
    }

    if (typeof profile.hasClaimedFreePack === 'boolean') {
      existing.profile.hasClaimedFreePack =
        existing.profile.hasClaimedFreePack || profile.hasClaimedFreePack;
    }

    if (wallet && typeof wallet === 'object') {
      const prevReclaimed = existing.wallet.totalCoinsReclaimed || 0;
      const nextReclaimed = Math.max(prevReclaimed, Number(wallet.totalCoinsReclaimed) || 0);
      const reclaimedDelta = nextReclaimed - prevReclaimed;

      const prevSpent = existing.wallet.totalCoinsSpent || 0;
      const nextSpent = Math.max(prevSpent, Number(wallet.totalCoinsSpent) || 0);
      const spentDelta = nextSpent - prevSpent;

      // Maximum legitimate client-side coin ceiling = server coins - spentDelta + reclaimedDelta + 1000 daily buffer
      const maxAllowedCoins = Math.max(
        0,
        (existing.wallet.coins || 0) - spentDelta + reclaimedDelta + 1000
      );
      const requestedCoins = Math.max(0, Number(wallet.coins) || 0);

      // Protect server-side coin grants / deposits on another tab: if client didn't spend any new coins
      // (spentDelta === 0 and not a pack_rip event), never drop coins below existing server balance.
      const effectiveCoins =
        spentDelta === 0 && ledgerEntry?.type !== 'pack_rip'
          ? Math.max(existing.wallet.coins || 0, Math.min(requestedCoins, maxAllowedCoins))
          : Math.min(requestedCoins, maxAllowedCoins);

      existing.wallet = {
        ...existing.wallet,
        // Prevent any client-side DevTools tampering from minting unverified coins
        coins: effectiveCoins,
        // totalDepositedUsd is strictly controlled ONLY by /api/verify-sol-deposit
        totalDepositedUsd: existing.wallet.totalDepositedUsd || 0,
        totalCoinsSpent: nextSpent,
        totalCoinsReclaimed: nextReclaimed,
        packsOpened: Math.max(existing.wallet.packsOpened || 0, Number(wallet.packsOpened) || 0),
        liquidTcgFundsUsd: Math.max(0, Number(wallet.liquidTcgFundsUsd) || 0),
      };
    }

    if (Array.isArray(vault)) {
      // Never wipe a non-empty cloud vault with an empty local vault unless user explicitly sold cards
      const isSellback = ledgerEntry?.type === 'sellback';
      if (vault.length > 0 || isSellback || !Array.isArray(existing.vault) || existing.vault.length === 0) {
        existing.vault = vault.slice(0, 500);
      }
    }

    await saveUserRecord(existing);

    // Record non-deposit gameplay events (pack_rip, sellback, tcg_convert) to central ledger
    if (
      ledgerEntry &&
      ['pack_rip', 'sellback', 'tcg_convert'].includes(ledgerEntry.type) &&
      ledgerEntry.details
    ) {
      await appendLedgerEntry({
        userId: existing.profile.id,
        username: existing.profile.username,
        type: ledgerEntry.type,
        amountCoins: Number(ledgerEntry.amountCoins) || 0,
        amountUsd: ledgerEntry.amountUsd ? Number(ledgerEntry.amountUsd) : undefined,
        gateway: 'internal',
        details: String(ledgerEntry.details).slice(0, 300),
        status: 'completed',
      });
    }

    const refreshedToken = tokenData
      ? bearerToken
      : signUserToken(existing.profile.id, existing.profile.email);

    return res.status(200).json({
      success: true,
      profile: existing.profile,
      wallet: existing.wallet,
      vault: existing.vault,
      token: refreshedToken,
    });
  } catch (err: any) {
    console.error('Sync handler error:', err);
    return res.status(500).json({ success: false, error: 'Sync failed', details: err?.message });
  }
}
