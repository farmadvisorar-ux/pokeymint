import { VercelRequest, VercelResponse, setCorsHeaders, getPlatformSettings } from './_db.js';
import { fetchLiveSolPriceDetailed, fetchLatestSolanaBlockhash } from './_solana.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);
  res.setHeader('Cache-Control', 'no-store, max-age=0');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }

  try {
    const [settings, solPriceInfo, latestBlock] = await Promise.all([
      getPlatformSettings(),
      fetchLiveSolPriceDetailed(),
      fetchLatestSolanaBlockhash(),
    ]);

    return res.status(200).json({
      success: true,
      solPriceUsd: solPriceInfo.price,
      isLive: solPriceInfo.isLive,
      priceSource: solPriceInfo.source,
      treasuryAddress: settings.solTreasuryAddress,
      minDepositUsd: settings.minDepositUsd,
      coinsPerDollar: settings.coinsPerDollar,
      blockhash: latestBlock?.blockhash || null,
      lastValidBlockHeight: latestBlock?.lastValidBlockHeight || null,
      network: 'Solana Mainnet-Beta',
    });
  } catch (err: any) {
    console.error('sol-info error:', err);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch Solana network status.',
      details: err?.message,
    });
  }
}
