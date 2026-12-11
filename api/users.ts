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
    const summaries = records.map((r) => ({
      profile: r.profile,
      wallet: r.wallet,
      vaultCardCount: r.vaultCardCount || (Array.isArray(r.vault) ? r.vault.length : 0),
      totalTcgFundsUsd: r.totalTcgFundsUsd || 0,
    }));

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
