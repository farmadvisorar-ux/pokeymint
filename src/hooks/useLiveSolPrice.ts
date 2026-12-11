import { useState, useEffect, useCallback } from 'react';
import {
  fetchLiveSolGatewayInfo,
  getLiveCachedSolRate,
  setLiveSolRateCache,
} from '../services/paymentService';

export interface LiveSolPriceState {
  priceUsd: number;
  previousPriceUsd: number | null;
  direction: 'up' | 'down' | 'flat';
  isLoading: boolean;
  lastUpdatedAt: number | null;
  refresh: () => Promise<void>;
}

let sharedPrice = getLiveCachedSolRate();
let sharedPrevPrice: number | null = null;
let sharedUpdatedAt: number | null = null;
let sharedLoading = false;
let pollTimer: number | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

/**
 * Direct browser-side multi-oracle SOL/USD fetcher (CORS-friendly institutional & exchange APIs)
 */
async function fetchDirectBrowserSolPrice(): Promise<number | null> {
  const clientFeeds: Array<() => Promise<number | null>> = [
    // 1. Pyth Network Hermes Oracle (native Solana oracle, CORS-enabled)
    async () => {
      const res = await fetch(
        'https://hermes.pyth.network/v2/updates/price/latest?ids[]=0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d'
      );
      if (!res.ok) return null;
      const json = await res.json();
      const priceObj = json?.parsed?.[0]?.price;
      if (!priceObj?.price || typeof priceObj?.expo !== 'number') return null;
      const p = Number(priceObj.price) * Math.pow(10, priceObj.expo);
      return p > 1 && p < 10000 ? Number(p.toFixed(2)) : null;
    },
    // 2. Coinbase Spot API (CORS-enabled)
    async () => {
      const res = await fetch('https://api.coinbase.com/v2/prices/SOL-USD/spot');
      if (!res.ok) return null;
      const json = await res.json();
      const p = parseFloat(json?.data?.amount);
      return p > 1 && p < 10000 ? Number(p.toFixed(2)) : null;
    },
    // 3. CryptoCompare Public Spot (CORS-enabled)
    async () => {
      const res = await fetch('https://min-api.cryptocompare.com/data/price?fsym=SOL&tsyms=USD');
      if (!res.ok) return null;
      const json = await res.json();
      const p = Number(json?.USD);
      return p > 1 && p < 10000 ? Number(p.toFixed(2)) : null;
    },
    // 4. CoinGecko Simple Price (CORS-enabled)
    async () => {
      const res = await fetch(
        'https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd'
      );
      if (!res.ok) return null;
      const json = await res.json();
      const p = Number(json?.solana?.usd);
      return p > 1 && p < 10000 ? Number(p.toFixed(2)) : null;
    },
  ];

  try {
    return await Promise.any(
      clientFeeds.map(async (fn) => {
        const val = await fn();
        if (!val) throw new Error('feed returned null');
        return val;
      })
    );
  } catch {
    return null;
  }
}

async function fetchGlobalSolPrice(): Promise<void> {
  if (sharedLoading) return;
  sharedLoading = true;
  notifyListeners();

  try {
    let nextPrice: number | null = null;

    // 1. Try our authoritative /api/sol-info endpoint first — ONLY accept if server confirms isLive === true
    try {
      const info = await fetchLiveSolGatewayInfo();
      if (info?.isLive && info.solPriceUsd > 1 && info.solPriceUsd < 10000) {
        nextPrice = Number(info.solPriceUsd.toFixed(2));
      }
    } catch {
      // fall through
    }

    // 2. If server API failed or wasn't live, query Pyth / Coinbase / CryptoCompare / CoinGecko directly in browser
    if (!nextPrice) {
      nextPrice = await fetchDirectBrowserSolPrice();
    }

    if (nextPrice && nextPrice > 1) {
      if (nextPrice !== sharedPrice) {
        sharedPrevPrice = sharedPrice;
        sharedPrice = nextPrice;
      }
      setLiveSolRateCache(nextPrice);
    }
    sharedUpdatedAt = Date.now();
  } finally {
    sharedLoading = false;
    notifyListeners();
  }
}

function ensurePollingStarted() {
  if (typeof window === 'undefined') return;
  if (pollTimer === null) {
    fetchGlobalSolPrice();
    pollTimer = window.setInterval(() => {
      fetchGlobalSolPrice();
    }, 20_000);
  }
}

export function useLiveSolPrice(): LiveSolPriceState {
  const [, forceUpdate] = useState(0);

  useEffect(() => {
    const listener = () => forceUpdate((n) => n + 1);
    listeners.add(listener);
    ensurePollingStarted();

    return () => {
      listeners.delete(listener);
      if (listeners.size === 0 && pollTimer !== null) {
        window.clearInterval(pollTimer);
        pollTimer = null;
      }
    };
  }, []);

  const refresh = useCallback(async () => {
    await fetchGlobalSolPrice();
  }, []);

  const direction: 'up' | 'down' | 'flat' =
    sharedPrevPrice === null || sharedPrice === sharedPrevPrice
      ? 'flat'
      : sharedPrice > sharedPrevPrice
      ? 'up'
      : 'down';

  return {
    priceUsd: sharedPrice,
    previousPriceUsd: sharedPrevPrice,
    direction,
    isLoading: sharedLoading,
    lastUpdatedAt: sharedUpdatedAt,
    refresh,
  };
}

export function formatSolAmount(usdAmount: number, solPriceUsd: number): string {
  if (!solPriceUsd || solPriceUsd <= 0) return '—';
  const sol = usdAmount / solPriceUsd;
  if (sol >= 100) return sol.toLocaleString('en-US', { maximumFractionDigits: 2 });
  if (sol >= 1)
    return sol.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  return sol.toFixed(4);
}
