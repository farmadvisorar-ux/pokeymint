const SOLANA_RPC_ENDPOINTS = [
  process.env.SOLANA_RPC_URL,
  'https://api.mainnet-beta.solana.com',
  'https://solana-rpc.publicnode.com',
  'https://rpc.ankr.com/solana',
].filter(Boolean) as string[];

const BASE58_REGEX = /^[1-9A-HJ-NP-Za-km-z]+$/;

// 20-second in-memory price cache per container
let cachedSolPrice: { price: number; fetchedAt: number; source: string } | null = null;

export const FALLBACK_SOL_PRICE_USD = 58.0;

/**
 * Extract clean Base58 Solana transaction signature from raw input or Solscan/Explorer URLs
 */
export function extractSolanaSignature(input: string): string | null {
  if (!input || typeof input !== 'string') return null;
  let cleaned = input.trim();

  // Strip explorer prefixes if user pasted a full Solscan or Solana Explorer link
  const txMatch = cleaned.match(/\/tx\/([1-9A-HJ-NP-Za-km-z]{70,100})/);
  if (txMatch && txMatch[1]) {
    cleaned = txMatch[1];
  } else {
    // Strip query string if any
    cleaned = cleaned.split('?')[0].split('#')[0].trim();
  }

  if (cleaned.length < 75 || cleaned.length > 98) {
    return null;
  }
  if (!BASE58_REGEX.test(cleaned)) {
    return null;
  }
  return cleaned;
}

export function isValidSolanaAddress(address: string): boolean {
  if (!address || typeof address !== 'string') return false;
  const trimmed = address.trim();
  return trimmed.length >= 32 && trimmed.length <= 44 && BASE58_REGEX.test(trimmed);
}

/**
 * Fetch live SOL/USD market rate from institutional & public feeds (Pyth, Coinbase, Kraken, CryptoCompare, Binance.US, CoinGecko)
 */
export async function fetchLiveSolPriceDetailed(): Promise<{
  price: number;
  isLive: boolean;
  source: string;
}> {
  if (cachedSolPrice && Date.now() - cachedSolPrice.fetchedAt < 20_000) {
    return { price: cachedSolPrice.price, isLive: true, source: cachedSolPrice.source };
  }

  const reqHeaders = {
    Accept: 'application/json',
    'User-Agent': 'PokeMint-Treasury/3.0',
  };

  const sources: Array<{ name: string; fetchPrice: () => Promise<number | null> }> = [
    // 1. Pyth Network Hermes (Solana's native institutional oracle — zero datacenter IP blocks)
    {
      name: 'pyth',
      fetchPrice: async () => {
        const res = await fetch(
          'https://hermes.pyth.network/v2/updates/price/latest?ids[]=0xef0d8b6fda2ceba41da15d4095d1da392a0d2f8ed0c6c7bc0f4cfac8c280b56d',
          { headers: reqHeaders, signal: AbortSignal.timeout(4000) }
        );
        if (!res.ok) return null;
        const json = await res.json();
        const priceObj = json?.parsed?.[0]?.price;
        if (!priceObj?.price || typeof priceObj?.expo !== 'number') return null;
        const p = Number(priceObj.price) * Math.pow(10, priceObj.expo);
        return p > 1 && p < 10000 ? p : null;
      },
    },
    // 2. Coinbase Spot Ticker
    {
      name: 'coinbase',
      fetchPrice: async () => {
        const res = await fetch('https://api.coinbase.com/v2/prices/SOL-USD/spot', {
          headers: reqHeaders,
          signal: AbortSignal.timeout(4000),
        });
        if (!res.ok) return null;
        const json = await res.json();
        const p = parseFloat(json?.data?.amount);
        return p > 1 && p < 10000 ? p : null;
      },
    },
    // 3. CryptoCompare Public Spot
    {
      name: 'cryptocompare',
      fetchPrice: async () => {
        const res = await fetch('https://min-api.cryptocompare.com/data/price?fsym=SOL&tsyms=USD', {
          headers: reqHeaders,
          signal: AbortSignal.timeout(4000),
        });
        if (!res.ok) return null;
        const json = await res.json();
        const p = Number(json?.USD);
        return p > 1 && p < 10000 ? p : null;
      },
    },
    // 4. Kraken Public Ticker
    {
      name: 'kraken',
      fetchPrice: async () => {
        const res = await fetch('https://api.kraken.com/0/public/Ticker?pair=SOLUSD', {
          headers: reqHeaders,
          signal: AbortSignal.timeout(4000),
        });
        if (!res.ok) return null;
        const json = await res.json();
        const pair = (json?.result?.SOLUSD || Object.values(json?.result || {})[0]) as any;
        const p = parseFloat(pair?.c?.[0]);
        return p > 1 && p < 10000 ? p : null;
      },
    },
    // 5. Binance.US Public Ticker
    {
      name: 'binance-us',
      fetchPrice: async () => {
        const res = await fetch('https://api.binance.us/api/v3/ticker/price?symbol=SOLUSD', {
          headers: reqHeaders,
          signal: AbortSignal.timeout(4000),
        });
        if (!res.ok) return null;
        const json = await res.json();
        const p = parseFloat(json?.price);
        return p > 1 && p < 10000 ? p : null;
      },
    },
    // 6. CoinGecko Simple Price
    {
      name: 'coingecko',
      fetchPrice: async () => {
        const res = await fetch(
          'https://api.coingecko.com/api/v3/simple/price?ids=solana&vs_currencies=usd',
          { headers: reqHeaders, signal: AbortSignal.timeout(4000) }
        );
        if (!res.ok) return null;
        const json = await res.json();
        const p = Number(json?.solana?.usd);
        return p > 1 && p < 10000 ? p : null;
      },
    },
  ];

  // Query first 3 feeds in parallel for lowest latency, then remaining sequentially if needed
  try {
    const fastWinner = await Promise.any(
      sources.slice(0, 3).map(async (src) => {
        const price = await src.fetchPrice();
        if (!price || Number.isNaN(price)) throw new Error(`${src.name} returned null`);
        return { price: Number(price.toFixed(2)), source: src.name };
      })
    );
    cachedSolPrice = { price: fastWinner.price, fetchedAt: Date.now(), source: fastWinner.source };
    return { price: fastWinner.price, isLive: true, source: fastWinner.source };
  } catch {
    // try backup feeds
  }

  for (const src of sources.slice(3)) {
    try {
      const price = await src.fetchPrice();
      if (price && !Number.isNaN(price)) {
        const rounded = Number(price.toFixed(2));
        cachedSolPrice = { price: rounded, fetchedAt: Date.now(), source: src.name };
        return { price: rounded, isLive: true, source: src.name };
      }
    } catch {
      // continue
    }
  }

  return {
    price: cachedSolPrice?.price || FALLBACK_SOL_PRICE_USD,
    isLive: Boolean(cachedSolPrice),
    source: cachedSolPrice?.source || 'fallback',
  };
}

export async function fetchLiveSolPriceUsd(): Promise<number> {
  const res = await fetchLiveSolPriceDetailed();
  return res.price;
}

/**
 * Execute JSON-RPC call across redundant Solana Mainnet endpoints
 */
async function solanaRpcCall(method: string, params: any[]): Promise<any> {
  let lastError: any = null;

  for (const endpoint of SOLANA_RPC_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          jsonrpc: '2.0',
          id: 1,
          method,
          params,
        }),
        signal: AbortSignal.timeout(6000),
      });

      if (!res.ok) {
        lastError = new Error(`RPC ${endpoint} HTTP ${res.status}`);
        continue;
      }

      const data = await res.json();
      if (data.error) {
        lastError = new Error(data.error.message || JSON.stringify(data.error));
        continue;
      }

      return data.result;
    } catch (err) {
      lastError = err;
    }
  }

  throw lastError || new Error('All Solana Mainnet RPC nodes failed to respond.');
}

export async function fetchLatestSolanaBlockhash(): Promise<{
  blockhash: string;
  lastValidBlockHeight: number;
} | null> {
  try {
    const res = await solanaRpcCall('getLatestBlockhash', [{ commitment: 'confirmed' }]);
    if (res?.value?.blockhash) {
      return {
        blockhash: res.value.blockhash,
        lastValidBlockHeight: res.value.lastValidBlockHeight || 0,
      };
    }
  } catch (err) {
    console.warn('Failed to fetch Solana blockhash:', err);
  }
  return null;
}

export interface VerifiedSolDeposit {
  verified: boolean;
  error?: string;
  signature?: string;
  netLamports?: number;
  solAmount?: number;
  senderAddress?: string;
  blockTime?: number;
}

/**
 * Authoritative On-Chain Solana Mainnet Deposit Verifier
 * Confirms transaction succeeded on-chain and measures exact net lamports received by treasuryAddress.
 */
export async function verifySolanaDepositOnChain(
  rawSignatureInput: string,
  treasuryAddress: string
): Promise<VerifiedSolDeposit> {
  const signature = extractSolanaSignature(rawSignatureInput);
  if (!signature) {
    return {
      verified: false,
      error:
        'Invalid Solana transaction signature. Please paste a valid Base58 transaction signature or Solscan link.',
    };
  }

  const targetTreasury = treasuryAddress.trim();
  let txResult: any = null;

  // Retry up to 4 times (1.5s apart) in case transaction was just broadcast by Phantom wallet
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      txResult = await solanaRpcCall('getTransaction', [
        signature,
        {
          encoding: 'jsonParsed',
          maxSupportedTransactionVersion: 0,
          commitment: 'confirmed',
        },
      ]);
      if (txResult) break;
    } catch (err: any) {
      if (attempt === 3) {
        return {
          verified: false,
          error: `Unable to reach Solana Mainnet RPC: ${err?.message || 'Network timeout'}. Please try again in a few seconds.`,
        };
      }
    }
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 1500));
    }
  }

  if (!txResult) {
    return {
      verified: false,
      error:
        'Transaction not found on Solana Mainnet yet. Make sure your transaction is confirmed on-chain (not Devnet/Testnet) and try again in a few seconds.',
    };
  }

  if (txResult.meta?.err !== null && txResult.meta?.err !== undefined) {
    return {
      verified: false,
      error: 'This Solana transaction failed on-chain and did not complete.',
    };
  }

  // Extract ordered account keys (base message keys + loaded Address Lookup Table keys for v0 transactions)
  const rawKeys: any[] = txResult.transaction?.message?.accountKeys || [];
  const accountEntries: Array<{ pubkey: string; signer: boolean }> = rawKeys.map((k: any) => {
    if (typeof k === 'string') return { pubkey: k, signer: false };
    return { pubkey: String(k?.pubkey || ''), signer: Boolean(k?.signer) };
  });

  const loadedWritable: string[] = txResult.meta?.loadedAddresses?.writable || [];
  const loadedReadonly: string[] = txResult.meta?.loadedAddresses?.readonly || [];
  loadedWritable.forEach((pk) => accountEntries.push({ pubkey: pk, signer: false }));
  loadedReadonly.forEach((pk) => accountEntries.push({ pubkey: pk, signer: false }));

  const treasuryIdx = accountEntries.findIndex((entry) => entry.pubkey === targetTreasury);
  if (treasuryIdx === -1) {
    return {
      verified: false,
      error: `This transaction did not send SOL to the official PokéMint SOL deposit address (${targetTreasury.slice(0, 6)}...${targetTreasury.slice(-6)}).`,
    };
  }

  if (accountEntries[treasuryIdx].signer) {
    return {
      verified: false,
      error: 'Invalid deposit transaction: treasury wallet cannot be the transaction sender.',
    };
  }

  const preBalances: number[] = txResult.meta?.preBalances || [];
  const postBalances: number[] = txResult.meta?.postBalances || [];
  const preLamports = Number(preBalances[treasuryIdx] || 0);
  const postLamports = Number(postBalances[treasuryIdx] || 0);
  const netLamports = postLamports - preLamports;

  if (netLamports <= 0) {
    return {
      verified: false,
      error: 'No net SOL deposit was received by the PokéMint treasury address in this transaction.',
    };
  }

  // Reject transactions older than 14 days to prevent claiming historical unrelated transfers
  const blockTime: number = txResult.blockTime ? Number(txResult.blockTime) * 1000 : Date.now();
  const fourteenDaysMs = 14 * 24 * 60 * 60 * 1000;
  if (txResult.blockTime && Date.now() - blockTime > fourteenDaysMs) {
    return {
      verified: false,
      error: 'This transaction is older than 14 days and cannot be claimed as a new deposit.',
    };
  }

  const solAmount = Number((netLamports / 1_000_000_000).toFixed(6));
  const senderAddress = accountEntries[0]?.pubkey || 'Unknown';

  return {
    verified: true,
    signature,
    netLamports,
    solAmount,
    senderAddress,
    blockTime,
  };
}
