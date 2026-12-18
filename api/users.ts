import { VercelRequest, VercelResponse, setCorsHeaders, listAllUsers, getStorageStatus } from './_db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }

  try {
    const records = await listAllUsers();
    const summaries = records.map((r) => {
      const vaultArr = Array.isArray(r.vault) ? r.vault : [];
      const vaultValue = vaultArr.reduce(
        (sum, item) => sum + (Number(item?.card?.tcgplayer?.marketPrice) || 0.25),
        0
      );
      const computedTcgFunds = Number(
        (vaultValue + (Number(r.wallet?.liquidTcgFundsUsd) || 0)).toFixed(2)
      );
      const totalTcgFundsUsd = Math.max(Number(r.totalTcgFundsUsd) || 0, computedTcgFunds);

      const sirCount = vaultArr.filter((item) => {
        const rarity = String(item?.card?.rarity || '');
        const price = Number(item?.card?.tcgplayer?.marketPrice) || 0;
        return (
          rarity.includes('Special Illustration') ||
          rarity.includes('Hyper Rare') ||
          rarity.includes('Secret Rare') ||
          rarity.includes('Illustration Rare') ||
          price >= 25
        );
      }).length;

      let bestCardName = 'Sealed Vault Reserve';
      let bestCardImage = '/packs/pokemint-card-back.jpg';
      let biggestHitUsd = 0;

      if (vaultArr.length > 0) {
        const sorted = [...vaultArr].sort(
          (a, b) =>
            (Number(b?.card?.tcgplayer?.marketPrice) || 0) -
            (Number(a?.card?.tcgplayer?.marketPrice) || 0)
        );
        const top = sorted[0]?.card;
        if (top) {
          bestCardName = top.name || bestCardName;
          bestCardImage = top.images?.small || top.images?.large || bestCardImage;
          biggestHitUsd = Number(top.tcgplayer?.marketPrice) || 0;
        }
      }

      return {
        profile: r.profile,
        wallet: r.wallet,
        vaultCardCount: vaultArr.length || r.vaultCardCount || 0,
        totalTcgFundsUsd,
        sirCount,
        bestCardName,
        bestCardImage,
        biggestHitUsd,
      };
    });

    return res.status(200).json({
      success: true,
      totalCount: records.length,
      storageStatus: getStorageStatus(),
      users: records.map((r) => r.profile),
      summaries,
    });
  } catch (err: any) {
    console.error('Users handler error:', err);
    return res.status(500).json({ error: 'Internal server error', details: err?.message });
  }
}
