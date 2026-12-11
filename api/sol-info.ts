import { VercelRequest, VercelResponse, setCorsHeaders, getPlatformSettings } from './_db';
import { fetchLiveSolPriceUsd, fetchLatestSolanaBlockhash } from './_solana';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }

  try {
    const [settings, solPriceUsd, latestBlock] = await Promise.all([
      getPlatformSettings(),
      fetchLiveSolPriceUsd(),
      fetchLatestSolanaBlockhash(),
    ]);

    return res.status(200).json({
      success: true,
      solPriceUsd,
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
