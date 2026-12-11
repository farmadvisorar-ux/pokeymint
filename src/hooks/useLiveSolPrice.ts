import { useState, useEffect, useCallback } from 'react';
import { fetchLiveSolGatewayInfo, getLiveCachedSolRate } from '../services/paymentService';

export interface LiveSolPriceState {
  priceUsd: number;
  previousPriceUsd: number | null;
  direction: 'up' | 'down' | 'flat';
  isLoading: boolean;
  lastUpdatedAt: number | null;
  refresh: () => Promise<void>;
}

// Shared module-level subscribers so every component (Navbar, Hero, Pack Cards, CoinStore)
// stays 100% synchronized to the exact same live SOL price without duplicate network calls.
let sharedPrice = getLiveCachedSolRate();
let sharedPrevPrice: number | null = null;
let sharedUpdatedAt: number | null = null;
let sharedLoading = false;
let pollTimer: number | null = null;
const listeners = new Set<() => void>();

function notifyListeners() {
  listeners.forEach((fn) => fn());
}

async function fetchGlobalSolPrice(): Promise<void> {
  if (sharedLoading) return;
  sharedLoading = true;
  notifyListeners();

  try {
    let nextPrice: number | null = null;

    // 1. Primary: our authoritative /api/sol-info serverless endpoint
    try {
      const info = await fetchLiveSolGatewayInfo();
      if (info?.solPriceUsd && info.solPriceUsd > 5 && info.solPriceUsd < 10000) {
        nextPrice = Number(info.solPriceUsd.toFixed(2));
      }
    } catch {
      // fall through
    }

    // 2. Fallback: direct public Coinbase spot feed (useful in offline/local Vite dev)
    if (!nextPrice) {
      try {
        const res = await fetch('https://api.coinbase.com/v2/prices/SOL-USD/spot');
        if (res.ok) {
          const json = await res.json();
          const parsed = parseFloat(json?.data?.amount);
          if (parsed > 5 && parsed < 10000) {
            nextPrice = Number(parsed.toFixed(2));
          }
        }
      } catch {
        // keep existing price
      }
    }

    if (nextPrice && nextPrice !== sharedPrice) {
      sharedPrevPrice = sharedPrice;
      sharedPrice = nextPrice;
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
    }, 25_000);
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
  if (sol >= 1) return sol.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 3 });
  return sol.toFixed(4);
}
