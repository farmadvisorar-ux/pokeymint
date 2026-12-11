import { PaymentReceipt, CryptoAsset, CryptoSymbol, UserWallet } from '../types/pokemon';
import { getAdminSettings, getCryptoGatewaySettings } from './adminService';
import { sendDepositReceiptEmail } from './emailService';

const RECEIPTS_STORAGE_KEY = 'pokemint_payment_receipts_v3_sol';

let liveSolRateCache = 58.0;

export function getLiveCachedSolRate(): number {
  return liveSolRateCache;
}

export function setLiveSolRateCache(priceUsd: number): void {
  if (priceUsd > 1 && priceUsd < 10000) {
    liveSolRateCache = Number(priceUsd.toFixed(2));
  }
}

export function getCryptoAssets(overrideSolRate?: number, overrideTreasury?: string): CryptoAsset[] {
  const custom = getCryptoGatewaySettings();
  const rate = overrideSolRate || liveSolRateCache;
  const address = overrideTreasury || custom.SOL;

  return [
    {
      symbol: 'SOL',
      name: 'Solana',
      network: 'Solana Mainnet-Beta',
      rateUsd: rate,
      depositAddress: address,
      decimals: 4,
      iconColor: '#14F195',
      bgGradient: 'from-emerald-500/20 via-teal-500/10 to-slate-900',
      confirmationsNeeded: 1,
      explorerUrlPrefix: 'https://solscan.io/tx/',
    },
  ];
}

export interface LiveSolGatewayInfo {
  solPriceUsd: number;
  isLive: boolean;
  priceSource?: string;
  treasuryAddress: string;
  minDepositUsd: number;
  coinsPerDollar: number;
  blockhash: string | null;
}

/**
 * Fetch real-time SOL/USD spot rate, official SOL treasury address, and latest Solana blockhash
 */
export async function fetchLiveSolGatewayInfo(): Promise<LiveSolGatewayInfo> {
  const fallbackSettings = getAdminSettings();
  const fallbackCrypto = getCryptoGatewaySettings();

  try {
    const res = await fetch('/api/sol-info', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      if (data?.success && data.solPriceUsd && Number(data.solPriceUsd) > 1) {
        const price = Number(Number(data.solPriceUsd).toFixed(2));
        if (data.isLive !== false) {
          liveSolRateCache = price;
        }
        return {
          solPriceUsd: price,
          isLive: data.isLive !== false,
          priceSource: data.priceSource || 'server',
          treasuryAddress: data.treasuryAddress || fallbackCrypto.SOL,
          minDepositUsd: Number(data.minDepositUsd) || fallbackSettings.minDepositUsd,
          coinsPerDollar: Number(data.coinsPerDollar) || fallbackSettings.coinsPerDollar,
          blockhash: data.blockhash || null,
        };
      }
    }
  } catch {
    // fallback
  }

  return {
    solPriceUsd: liveSolRateCache,
    isLive: false,
    priceSource: 'fallback',
    treasuryAddress: fallbackCrypto.SOL,
    minDepositUsd: fallbackSettings.minDepositUsd,
    coinsPerDollar: fallbackSettings.coinsPerDollar,
    blockhash: null,
  };
}

export function calculateDepositCoins(amountUsd: number): {
  baseCoins: number;
  bonusCoins: number;
  totalCoins: number;
} {
  const settings = getAdminSettings();
  const baseCoins = Math.round(amountUsd * settings.coinsPerDollar);
  let bonusPercent = 0;

  if (amountUsd >= 2000) bonusPercent = 0.30;
  else if (amountUsd >= 1000) bonusPercent = 0.25;
  else if (amountUsd >= 500) bonusPercent = 0.20;
  else if (amountUsd >= 250) bonusPercent = 0.14;
  else if (amountUsd >= 100) bonusPercent = 0.10;
  else if (amountUsd >= 50) bonusPercent = 0.05;

  const bonusCoins = Math.round(baseCoins * bonusPercent);
  return {
    baseCoins,
    bonusCoins,
    totalCoins: baseCoins + bonusCoins,
  };
}

export function calculateCryptoConversion(
  amountUsd: number,
  _symbol: CryptoSymbol = 'SOL',
  customSolRate?: number
) {
  const rate = customSolRate && customSolRate > 0 ? customSolRate : liveSolRateCache;
  const rawCrypto = amountUsd / rate;
  const formattedCrypto = rawCrypto.toFixed(4);

  const { baseCoins, bonusCoins, totalCoins } = calculateDepositCoins(amountUsd);

  return {
    cryptoAmount: formattedCrypto,
    cryptoNumber: parseFloat(formattedCrypto),
    rateUsd: rate,
    baseCoins,
    bonusCoins,
    totalCoins,
  };
}

/**
 * Verify a real on-chain Solana Mainnet transaction via /api/verify-sol-deposit
 * Zero simulation: coins are ONLY minted when the server confirms real SOL landed in the treasury wallet.
 */
export async function verifyOnChainSolPayment(
  txSignatureOrUrl: string,
  expectedUsd: number,
  userId: string,
  userEmail: string,
  username: string
): Promise<{
  success: boolean;
  receipt?: PaymentReceipt;
  wallet?: UserWallet;
  coinsCredited?: number;
  usdCredited?: number;
  error?: string;
}> {
  if (!txSignatureOrUrl || !txSignatureOrUrl.trim()) {
    return {
      success: false,
      error: 'Please enter your Solana transaction signature (or use 1-Click Phantom Wallet Pay).',
    };
  }

  try {
    const res = await fetch('/api/verify-sol-deposit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        signature: txSignatureOrUrl.trim(),
        expectedUsd,
        userId,
        userEmail,
        username,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success || !data.receipt) {
      return {
        success: false,
        error: data?.error || 'Solana Mainnet verification failed. Ensure the transaction is confirmed.',
      };
    }

    saveReceipt(data.receipt);
    sendDepositReceiptEmail(
      userEmail,
      username,
      data.coinsCredited || data.receipt.coinsCredited,
      'SOL',
      data.receipt.txHash || txSignatureOrUrl
    );

    return {
      success: true,
      receipt: data.receipt,
      wallet: data.wallet,
      coinsCredited: data.coinsCredited,
      usdCredited: data.usdCredited,
    };
  } catch (err: any) {
    return {
      success: false,
      error: err?.message || 'Unable to reach Solana verification server. Please try again.',
    };
  }
}

function saveReceipt(receipt: PaymentReceipt): void {
  try {
    const raw = localStorage.getItem(RECEIPTS_STORAGE_KEY);
    const list: PaymentReceipt[] = raw ? JSON.parse(raw) : [];
    list.unshift(receipt);
    localStorage.setItem(RECEIPTS_STORAGE_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // ignore
  }
}

export function getAllPaymentReceipts(): PaymentReceipt[] {
  try {
    const raw = localStorage.getItem(RECEIPTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
