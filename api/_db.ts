import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

export interface VercelRequest {
  method?: string;
  body?: any;
  query?: Record<string, string | string[] | undefined>;
  headers?: Record<string, string | string[] | undefined>;
}

export interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: any) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

export interface CloudUserProfile {
  id: string;
  email: string;
  username: string;
  avatarSeed: string;
  createdAt: number;
  role: 'admin' | 'trainer';
  hasClaimedFreePack?: boolean;
}

export interface CloudUserWallet {
  coins: number;
  totalDepositedUsd: number;
  totalCoinsSpent: number;
  totalCoinsReclaimed: number;
  packsOpened: number;
  liquidTcgFundsUsd: number;
  lastDailyClaimAt?: number;
}

export interface CloudUserRecord {
  profile: CloudUserProfile;
  passwordHash: string;
  wallet: CloudUserWallet;
  vault: any[];
  vaultCardCount: number;
  totalTcgFundsUsd: number;
  updatedAt: number;
}

export interface CloudAuditEntry {
  id: string;
  timestamp: number;
  userId: string;
  username: string;
  type: 'deposit' | 'pack_rip' | 'sellback' | 'admin_grant' | 'tcg_convert' | 'signup';
  amountUsd?: number;
  amountCoins: number;
  gateway?: 'crypto' | 'internal';
  paymentReference?: string;
  details: string;
  status: 'completed' | 'refunded' | 'failed';
  merchantTarget?: string;
}

export interface CloudPlatformSettings {
  minPackCostCoins: number;
  minDepositUsd: number;
  houseProfitMarginPercent: number;
  maxPullValueUsd: number;
  topHitCardOdds: number;
  coinsPerDollar: number;
  allowGuestMode: boolean;
  maintenanceMode: boolean;
  solTreasuryAddress: string;
}

export interface ClaimedTxRecord {
  signature: string;
  userId: string;
  username: string;
  userEmail: string;
  lamports: number;
  solAmount: number;
  usdValue: number;
  coinsCredited: number;
  claimedAt: number;
}

export interface PasswordResetRecord {
  email: string;
  userId: string;
  username: string;
  codeHash: string;
  tokenHash: string;
  createdAt: number;
  expiresAt: number;
  attempts: number;
}

// Hardcoded official Solana (SOL) treasury receiving wallet — immutable
export const DEFAULT_SOL_TREASURY = 'E9HtoUcLeBhKeGtz23YkKsBP1N1dSndLFP7aAKRvtc8Q';

export const ADMIN_MASTER_PASSKEY =
  process.env.ADMIN_MASTER_PASSKEY || 'POKEMINT_ADMIN_2026';

const TOKEN_SECRET =
  process.env.AUTH_TOKEN_SECRET ||
  process.env.UPSTASH_REDIS_REST_TOKEN ||
  process.env.KV_REST_API_TOKEN ||
  'pokemint-hmac-secret-2026-v3';

export const DEFAULT_PLATFORM_SETTINGS: CloudPlatformSettings = {
  minPackCostCoins: 15000,
  minDepositUsd: 25.0,
  houseProfitMarginPercent: 92,
  maxPullValueUsd: 5275000.0,
  topHitCardOdds: 1000,
  coinsPerDollar: 1000,
  allowGuestMode: false,
  maintenanceMode: false,
  solTreasuryAddress: DEFAULT_SOL_TREASURY,
};

// Password & Session Token Cryptography
export function hashPassword(plain: string): string {
  const salt = 'pokemint_salt_v3';
  return crypto.createHash('sha256').update(`${salt}:${plain}`).digest('hex');
}

export function verifyPassword(plain: string, storedHash: string): boolean {
  if (!plain || !storedHash || storedHash === '***') return false;
  const hashed = hashPassword(plain);
  if (storedHash === hashed) return true;
  // Support legacy plain match for seed admin migration
  if (storedHash === plain) return true;
  return false;
}

export function signUserToken(userId: string, email: string): string {
  const payload = `${userId}:${email.toLowerCase()}`;
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('hex');
  return `${Buffer.from(payload, 'utf8').toString('base64url')}.${sig}`;
}

export function verifyUserToken(token?: string | null): { userId: string; email: string } | null {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  try {
    const [b64, sig] = token.split('.');
    const payload = Buffer.from(b64, 'base64url').toString('utf8');
    const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('hex');
    if (sig !== expected) return null;
    const idx = payload.indexOf(':');
    if (idx < 0) return null;
    return {
      userId: payload.slice(0, idx),
      email: payload.slice(idx + 1),
    };
  } catch {
    return null;
  }
}

export function setCorsHeaders(res: VercelResponse): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Admin-Passkey');
}

// ============================================================================
// STORAGE ENGINE: Upstash Redis -> Neon Postgres HTTP -> Local /tmp JSON Fallback
// ============================================================================

function getRedisCredentials(): { url: string; token: string } | null {
  const directUrl = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const directToken = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  if (directUrl && directToken) {
    return { url: directUrl.replace(/\/$/, ''), token: directToken };
  }

  // Auto-detect custom-prefixed Vercel Marketplace Upstash Redis / KV env vars
  // e.g. STORAGE_KV_REST_API_URL / UPSTASH_KV_REST_API_URL / *_REDIS_REST_URL
  for (const key of Object.keys(process.env)) {
    if (key.endsWith('_REST_API_URL')) {
      const prefix = key.slice(0, -'_REST_API_URL'.length);
      const urlVal = process.env[key];
      const tokenVal = process.env[`${prefix}_REST_API_TOKEN`];
      if (urlVal && tokenVal) {
        return { url: urlVal.replace(/\/$/, ''), token: tokenVal };
      }
    }
    if (key.endsWith('_REDIS_REST_URL')) {
      const prefix = key.slice(0, -'_REDIS_REST_URL'.length);
      const urlVal = process.env[key];
      const tokenVal = process.env[`${prefix}_REDIS_REST_TOKEN`];
      if (urlVal && tokenVal) {
        return { url: urlVal.replace(/\/$/, ''), token: tokenVal };
      }
    }
  }

  return null;
}

function getNeonConnectionString(): string | null {
  const conn = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (conn && conn.includes('neon.tech')) {
    return conn;
  }
  return null;
}

export function getStorageStatus(): {
  persistent: boolean;
  provider: 'upstash-redis' | 'neon-postgres' | 'ephemeral-tmp';
  message: string;
} {
  if (getRedisCredentials()) {
    return {
      persistent: true,
      provider: 'upstash-redis',
      message: 'Connected to Upstash Redis persistent cloud database.',
    };
  }
  if (getNeonConnectionString()) {
    return {
      persistent: true,
      provider: 'neon-postgres',
      message: 'Connected to Neon Serverless Postgres cloud database.',
    };
  }
  return {
    persistent: false,
    provider: 'ephemeral-tmp',
    message:
      'Running on temporary serverless disk (/tmp). Connect Upstash Redis or Neon Postgres in Vercel -> Storage for permanent storage.',
  };
}

// Upstash Redis Command Helper
async function redisCmd(command: (string | number)[]): Promise<any> {
  const creds = getRedisCredentials();
  if (!creds) throw new Error('Redis credentials not configured');

  const res = await fetch(creds.url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${creds.token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(command),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Upstash Redis HTTP ${res.status}: ${errText}`);
  }
  const data = await res.json();
  if (data.error) {
    throw new Error(`Upstash Redis error: ${data.error}`);
  }
  return data.result;
}

// Neon Postgres HTTP SQL Helper (Zero dependencies)
let neonTableInitialized = false;
async function neonQuery(query: string, params: any[] = []): Promise<any[]> {
  const conn = getNeonConnectionString();
  if (!conn) throw new Error('Neon connection string not configured');
  const parsedUrl = new URL(conn);
  const endpoint = `https://${parsedUrl.host}/sql`;

  const execSql = async (q: string, p: any[]) => {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Neon-Connection-String': conn,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ query: q, params: p }),
    });
    if (!res.ok) {
      throw new Error(`Neon HTTP ${res.status}: ${await res.text()}`);
    }
    const data = await res.json();
    return data.rows || [];
  };

  if (!neonTableInitialized) {
    await execSql(
      'CREATE TABLE IF NOT EXISTS pokemint_kv (namespace TEXT NOT NULL, k TEXT NOT NULL, v TEXT NOT NULL, updated_at BIGINT NOT NULL, PRIMARY KEY (namespace, k))',
      []
    );
    neonTableInitialized = true;
  }

  return execSql(query, params);
}

// Local /tmp Fallback Store (Development & Pre-DB Setup)
interface LocalStoreShape {
  users: Record<string, CloudUserRecord>;
  emailIndex: Record<string, string>;
  usedTx: Record<string, ClaimedTxRecord>;
  resetTokens?: Record<string, PasswordResetRecord>;
  ledger: CloudAuditEntry[];
  settings: CloudPlatformSettings;
}

const LOCAL_DB_PATH = path.join(os.tmpdir(), 'pokemint_cloud_store_v3.json');

function createSeedAdminRecord(): CloudUserRecord {
  return {
    profile: {
      id: 'ADM-001',
      email: 'admin@pokeymint.com',
      username: 'PlatformAdmin',
      avatarSeed: 'admin',
      createdAt: 1704067200000,
      role: 'admin',
      hasClaimedFreePack: true,
    },
    passwordHash: hashPassword('admin2026'),
    wallet: {
      coins: 0,
      totalDepositedUsd: 0,
      totalCoinsSpent: 0,
      totalCoinsReclaimed: 0,
      packsOpened: 0,
      liquidTcgFundsUsd: 0,
    },
    vault: [],
    vaultCardCount: 0,
    totalTcgFundsUsd: 0,
    updatedAt: 1704067200000,
  };
}

function readLocalStore(): LocalStoreShape {
  try {
    if (fs.existsSync(LOCAL_DB_PATH)) {
      const raw = fs.readFileSync(LOCAL_DB_PATH, 'utf8');
      const parsed = JSON.parse(raw);
      if (parsed && parsed.users) return parsed;
    }
  } catch (err) {
    console.warn('Local store read fallback:', err);
  }
  const admin = createSeedAdminRecord();
  const initial: LocalStoreShape = {
    users: { [admin.profile.id]: admin },
    emailIndex: { [admin.profile.email]: admin.profile.id },
    usedTx: {},
    ledger: [
      {
        id: 'LEDGER-BOOT-001',
        timestamp: Date.now(),
        userId: 'SYSTEM',
        username: 'System Core',
        type: 'admin_grant',
        amountCoins: 0,
        amountUsd: 0,
        gateway: 'internal',
        details: 'PokéMint SOL-Only On-Chain Treasury & Cloud User Ledger online.',
        status: 'completed',
      },
    ],
    settings: { ...DEFAULT_PLATFORM_SETTINGS },
  };
  writeLocalStore(initial);
  return initial;
}

function writeLocalStore(store: LocalStoreShape): void {
  try {
    fs.writeFileSync(LOCAL_DB_PATH, JSON.stringify(store), 'utf8');
  } catch (err) {
    console.warn('Local store write fallback:', err);
  }
}

// ============================================================================
// UNIFIED DATA ACCESS OPERATIONS
// ============================================================================

export function computeVaultTcgFunds(vault: any[], liquidFunds: number = 0): number {
  if (!Array.isArray(vault)) return Number((liquidFunds || 0).toFixed(2));
  const cardsVal = vault.reduce((sum, item) => {
    const price = item?.card?.tcgplayer?.marketPrice;
    return sum + (typeof price === 'number' ? price : 0.25);
  }, 0);
  return Number((cardsVal + (liquidFunds || 0)).toFixed(2));
}

async function ensureSeedAdmin(): Promise<void> {
  const existing = await getUserById('ADM-001');
  if (!existing) {
    const admin = createSeedAdminRecord();
    await saveUserRecord(admin);
  }
}

export async function getUserById(userId: string): Promise<CloudUserRecord | null> {
  if (!userId) return null;
  if (getRedisCredentials()) {
    const raw = await redisCmd(['HGET', 'pokemint:users:v3', userId]);
    return raw ? JSON.parse(raw) : null;
  }
  if (getNeonConnectionString()) {
    const rows = await neonQuery('SELECT v FROM pokemint_kv WHERE namespace = $1 AND k = $2', [
      'users',
      userId,
    ]);
    return rows.length > 0 ? JSON.parse(rows[0].v) : null;
  }
  const store = readLocalStore();
  return store.users[userId] || null;
}

export async function getUserByEmail(email: string): Promise<CloudUserRecord | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return null;

  if (cleanEmail === 'admin@pokeymint.com') {
    await ensureSeedAdmin();
  }

  if (getRedisCredentials()) {
    const userId = await redisCmd(['HGET', 'pokemint:emails:v3', cleanEmail]);
    if (userId) {
      return getUserById(userId);
    }
    return null;
  }
  if (getNeonConnectionString()) {
    const rows = await neonQuery('SELECT v FROM pokemint_kv WHERE namespace = $1 AND k = $2', [
      'emails',
      cleanEmail,
    ]);
    if (rows.length > 0) {
      return getUserById(rows[0].v);
    }
    return null;
  }
  const store = readLocalStore();
  const id = store.emailIndex[cleanEmail];
  return id ? store.users[id] || null : null;
}

export async function saveUserRecord(record: CloudUserRecord): Promise<void> {
  const cleanEmail = record.profile.email.trim().toLowerCase();
  record.profile.email = cleanEmail;
  record.vaultCardCount = Array.isArray(record.vault) ? record.vault.length : record.vaultCardCount || 0;
  record.totalTcgFundsUsd = computeVaultTcgFunds(record.vault, record.wallet.liquidTcgFundsUsd || 0);
  record.updatedAt = Date.now();

  if (getRedisCredentials()) {
    await Promise.all([
      redisCmd(['HSET', 'pokemint:users:v3', record.profile.id, JSON.stringify(record)]),
      redisCmd(['HSET', 'pokemint:emails:v3', cleanEmail, record.profile.id]),
    ]);
    return;
  }
  if (getNeonConnectionString()) {
    const now = Date.now();
    await neonQuery(
      'INSERT INTO pokemint_kv (namespace, k, v, updated_at) VALUES ($1, $2, $3, $4) ON CONFLICT (namespace, k) DO UPDATE SET v = EXCLUDED.v, updated_at = EXCLUDED.updated_at',
      ['users', record.profile.id, JSON.stringify(record), now]
    );
    await neonQuery(
      'INSERT INTO pokemint_kv (namespace, k, v, updated_at) VALUES ($1, $2, $3, $4) ON CONFLICT (namespace, k) DO UPDATE SET v = EXCLUDED.v, updated_at = EXCLUDED.updated_at',
      ['emails', cleanEmail, record.profile.id, now]
    );
    return;
  }
  const store = readLocalStore();
  store.users[record.profile.id] = record;
  store.emailIndex[cleanEmail] = record.profile.id;
  writeLocalStore(store);
}

export async function updateUserEmailIndex(
  oldEmail: string,
  newEmail: string,
  userId: string
): Promise<void> {
  const cleanOld = oldEmail.trim().toLowerCase();
  const cleanNew = newEmail.trim().toLowerCase();

  if (getRedisCredentials()) {
    const ops: Promise<any>[] = [
      redisCmd(['HSET', 'pokemint:emails:v3', cleanNew, userId]),
    ];
    if (cleanOld && cleanOld !== cleanNew) {
      ops.push(redisCmd(['HDEL', 'pokemint:emails:v3', cleanOld]));
    }
    await Promise.all(ops);
    return;
  }
  if (getNeonConnectionString()) {
    const now = Date.now();
    await neonQuery(
      'INSERT INTO pokemint_kv (namespace, k, v, updated_at) VALUES ($1, $2, $3, $4) ON CONFLICT (namespace, k) DO UPDATE SET v = EXCLUDED.v, updated_at = EXCLUDED.updated_at',
      ['emails', cleanNew, userId, now]
    );
    if (cleanOld && cleanOld !== cleanNew) {
      await neonQuery('DELETE FROM pokemint_kv WHERE namespace = $1 AND k = $2', [
        'emails',
        cleanOld,
      ]);
    }
    return;
  }
  const store = readLocalStore();
  if (cleanOld && cleanOld !== cleanNew) {
    delete store.emailIndex[cleanOld];
  }
  store.emailIndex[cleanNew] = userId;
  writeLocalStore(store);
}

// ============================================================================
// PASSWORD RESET TOKEN STORAGE (15-MINUTE SINGLE-USE TOKENS)
// ============================================================================

export function hashResetSecret(secret: string): string {
  return crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(`reset:${secret.trim()}`)
    .digest('hex');
}

export async function savePasswordResetToken(record: PasswordResetRecord): Promise<void> {
  const cleanEmail = record.email.trim().toLowerCase();
  const normalized: PasswordResetRecord = { ...record, email: cleanEmail };

  if (getRedisCredentials()) {
    await redisCmd([
      'HSET',
      'pokemint:reset_tokens:v3',
      cleanEmail,
      JSON.stringify(normalized),
    ]);
    return;
  }
  if (getNeonConnectionString()) {
    await neonQuery(
      'INSERT INTO pokemint_kv (namespace, k, v, updated_at) VALUES ($1, $2, $3, $4) ON CONFLICT (namespace, k) DO UPDATE SET v = EXCLUDED.v, updated_at = EXCLUDED.updated_at',
      ['reset_tokens', cleanEmail, JSON.stringify(normalized), Date.now()]
    );
    return;
  }
  const store = readLocalStore();
  if (!store.resetTokens) store.resetTokens = {};
  store.resetTokens[cleanEmail] = normalized;
  writeLocalStore(store);
}

export async function getPasswordResetToken(
  email: string
): Promise<PasswordResetRecord | null> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return null;

  if (getRedisCredentials()) {
    const raw = await redisCmd(['HGET', 'pokemint:reset_tokens:v3', cleanEmail]);
    return raw ? JSON.parse(raw) : null;
  }
  if (getNeonConnectionString()) {
    const rows = await neonQuery(
      'SELECT v FROM pokemint_kv WHERE namespace = $1 AND k = $2',
      ['reset_tokens', cleanEmail]
    );
    return rows.length > 0 ? JSON.parse(rows[0].v) : null;
  }
  const store = readLocalStore();
  return store.resetTokens?.[cleanEmail] || null;
}

export async function deletePasswordResetToken(email: string): Promise<void> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail) return;

  if (getRedisCredentials()) {
    await redisCmd(['HDEL', 'pokemint:reset_tokens:v3', cleanEmail]);
    return;
  }
  if (getNeonConnectionString()) {
    await neonQuery('DELETE FROM pokemint_kv WHERE namespace = $1 AND k = $2', [
      'reset_tokens',
      cleanEmail,
    ]);
    return;
  }
  const store = readLocalStore();
  if (store.resetTokens) {
    delete store.resetTokens[cleanEmail];
    writeLocalStore(store);
  }
}

export async function listAllUsers(): Promise<CloudUserRecord[]> {
  await ensureSeedAdmin();

  if (getRedisCredentials()) {
    const raw = await redisCmd(['HGETALL', 'pokemint:users:v3']);
    const list: CloudUserRecord[] = [];
    if (Array.isArray(raw)) {
      for (let i = 1; i < raw.length; i += 2) {
        try {
          list.push(JSON.parse(raw[i]));
        } catch {
          // skip malformed
        }
      }
    } else if (raw && typeof raw === 'object') {
      Object.values(raw).forEach((v: any) => {
        try {
          list.push(typeof v === 'string' ? JSON.parse(v) : v);
        } catch {
          // skip
        }
      });
    }
    return list.sort((a, b) => b.profile.createdAt - a.profile.createdAt);
  }

  if (getNeonConnectionString()) {
    const rows = await neonQuery('SELECT v FROM pokemint_kv WHERE namespace = $1', ['users']);
    const list: CloudUserRecord[] = rows
      .map((r) => {
        try {
          return JSON.parse(r.v);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
    return list.sort((a, b) => b.profile.createdAt - a.profile.createdAt);
  }

  const store = readLocalStore();
  return Object.values(store.users).sort((a, b) => b.profile.createdAt - a.profile.createdAt);
}

// Anti-Replay / Double-Spend Atomic Lock for Solana Signatures
export async function isTxSignatureUsed(signature: string): Promise<boolean> {
  if (getRedisCredentials()) {
    const exists = await redisCmd(['HEXISTS', 'pokemint:used_tx:v3', signature]);
    return Number(exists) === 1;
  }
  if (getNeonConnectionString()) {
    const rows = await neonQuery('SELECT k FROM pokemint_kv WHERE namespace = $1 AND k = $2', [
      'used_tx',
      signature,
    ]);
    return rows.length > 0;
  }
  const store = readLocalStore();
  return Boolean(store.usedTx[signature]);
}

export async function claimTxSignatureAtomically(claim: ClaimedTxRecord): Promise<boolean> {
  if (getRedisCredentials()) {
    const added = await redisCmd([
      'HSETNX',
      'pokemint:used_tx:v3',
      claim.signature,
      JSON.stringify(claim),
    ]);
    return Number(added) === 1;
  }
  if (getNeonConnectionString()) {
    const rows = await neonQuery(
      'INSERT INTO pokemint_kv (namespace, k, v, updated_at) VALUES ($1, $2, $3, $4) ON CONFLICT (namespace, k) DO NOTHING RETURNING k',
      ['used_tx', claim.signature, JSON.stringify(claim), Date.now()]
    );
    return rows.length > 0;
  }
  const store = readLocalStore();
  if (store.usedTx[claim.signature]) return false;
  store.usedTx[claim.signature] = claim;
  writeLocalStore(store);
  return true;
}

// Central Audit Ledger
export async function appendLedgerEntry(
  entry: Omit<CloudAuditEntry, 'id' | 'timestamp'> & { id?: string; timestamp?: number }
): Promise<CloudAuditEntry> {
  const full: CloudAuditEntry = {
    ...entry,
    id: entry.id || `LEDGER-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    timestamp: entry.timestamp || Date.now(),
  };

  if (getRedisCredentials()) {
    await redisCmd(['LPUSH', 'pokemint:ledger:v3', JSON.stringify(full)]);
    await redisCmd(['LTRIM', 'pokemint:ledger:v3', '0', '499']);
    return full;
  }
  if (getNeonConnectionString()) {
    await neonQuery(
      'INSERT INTO pokemint_kv (namespace, k, v, updated_at) VALUES ($1, $2, $3, $4) ON CONFLICT (namespace, k) DO UPDATE SET v = EXCLUDED.v, updated_at = EXCLUDED.updated_at',
      ['ledger', full.id, JSON.stringify(full), full.timestamp]
    );
    return full;
  }
  const store = readLocalStore();
  store.ledger = [full, ...store.ledger].slice(0, 500);
  writeLocalStore(store);
  return full;
}

export async function getLedgerEntries(): Promise<CloudAuditEntry[]> {
  if (getRedisCredentials()) {
    const raw = await redisCmd(['LRANGE', 'pokemint:ledger:v3', '0', '499']);
    if (Array.isArray(raw)) {
      return raw
        .map((item) => {
          try {
            return JSON.parse(item);
          } catch {
            return null;
          }
        })
        .filter(Boolean);
    }
    return [];
  }
  if (getNeonConnectionString()) {
    const rows = await neonQuery(
      'SELECT v FROM pokemint_kv WHERE namespace = $1 ORDER BY updated_at DESC LIMIT 500',
      ['ledger']
    );
    return rows
      .map((r) => {
        try {
          return JSON.parse(r.v);
        } catch {
          return null;
        }
      })
      .filter(Boolean);
  }
  const store = readLocalStore();
  return store.ledger;
}

export async function clearLedgerEntries(): Promise<void> {
  if (getRedisCredentials()) {
    await redisCmd(['DEL', 'pokemint:ledger:v3']);
    return;
  }
  if (getNeonConnectionString()) {
    await neonQuery('DELETE FROM pokemint_kv WHERE namespace = $1', ['ledger']);
    return;
  }
  const store = readLocalStore();
  store.ledger = [];
  writeLocalStore(store);
}

// Platform Settings & Official SOL Treasury Wallet (SOL receiving wallet strictly hardcoded)
export async function getPlatformSettings(): Promise<CloudPlatformSettings> {
  if (getRedisCredentials()) {
    const raw = await redisCmd(['GET', 'pokemint:settings:v3']);
    if (raw) {
      try {
        return {
          ...DEFAULT_PLATFORM_SETTINGS,
          ...JSON.parse(raw),
          solTreasuryAddress: DEFAULT_SOL_TREASURY,
        };
      } catch {
        // fallback
      }
    }
    return { ...DEFAULT_PLATFORM_SETTINGS, solTreasuryAddress: DEFAULT_SOL_TREASURY };
  }
  if (getNeonConnectionString()) {
    const rows = await neonQuery('SELECT v FROM pokemint_kv WHERE namespace = $1 AND k = $2', [
      'config',
      'settings',
    ]);
    if (rows.length > 0) {
      try {
        return {
          ...DEFAULT_PLATFORM_SETTINGS,
          ...JSON.parse(rows[0].v),
          solTreasuryAddress: DEFAULT_SOL_TREASURY,
        };
      } catch {
        // fallback
      }
    }
    return { ...DEFAULT_PLATFORM_SETTINGS, solTreasuryAddress: DEFAULT_SOL_TREASURY };
  }
  const store = readLocalStore();
  return {
    ...DEFAULT_PLATFORM_SETTINGS,
    ...(store.settings || {}),
    solTreasuryAddress: DEFAULT_SOL_TREASURY,
  };
}

export async function savePlatformSettings(
  partial: Partial<CloudPlatformSettings>
): Promise<CloudPlatformSettings> {
  const current = await getPlatformSettings();
  const updated: CloudPlatformSettings = {
    ...current,
    ...partial,
    solTreasuryAddress: DEFAULT_SOL_TREASURY,
  };

  if (getRedisCredentials()) {
    await redisCmd(['SET', 'pokemint:settings:v3', JSON.stringify(updated)]);
    return updated;
  }
  if (getNeonConnectionString()) {
    await neonQuery(
      'INSERT INTO pokemint_kv (namespace, k, v, updated_at) VALUES ($1, $2, $3, $4) ON CONFLICT (namespace, k) DO UPDATE SET v = EXCLUDED.v, updated_at = EXCLUDED.updated_at',
      ['config', 'settings', JSON.stringify(updated), Date.now()]
    );
    return updated;
  }
  const store = readLocalStore();
  store.settings = updated;
  writeLocalStore(store);
  return updated;
}

export function calculateServerDepositCoins(
  amountUsd: number,
  coinsPerDollar: number = 1000
): { baseCoins: number; bonusCoins: number; totalCoins: number } {
  const baseCoins = Math.round(amountUsd * coinsPerDollar);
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

// ============================================================================
// EMAIL ENGAGEMENT STATE (lifecycle / newsletter / unsubscribe tracking)
// Stored separately from user records so client syncs can never overwrite it.
// ============================================================================

export interface EmailEngagementState {
  userId: string;
  unsubscribed: boolean;
  unsubscribedAt?: number;
  /** Map of email key -> last sent timestamp (welcome, free_pack, first_deposit, ...). */
  sent: Record<string, number>;
  /** Last time ANY marketing/lifecycle email went to this user (frequency cap). */
  lastSentAt?: number;
  /** YYYY-MM-DD of the last newsletter edition delivered (idempotency guard). */
  lastNewsletterDate?: string;
  newslettersSent?: number;
}

const EMAIL_STATE_REDIS_KEY = 'pokemint:email_state:v1';
const EMAIL_STATE_NAMESPACE = 'email_state';

function readLocalEmailStates(): Record<string, EmailEngagementState> {
  const store = readLocalStore() as LocalStoreShape & {
    emailStates?: Record<string, EmailEngagementState>;
  };
  return store.emailStates || {};
}

function writeLocalEmailStates(states: Record<string, EmailEngagementState>): void {
  const store = readLocalStore() as LocalStoreShape & {
    emailStates?: Record<string, EmailEngagementState>;
  };
  store.emailStates = states;
  writeLocalStore(store);
}

export function emptyEmailState(userId: string): EmailEngagementState {
  return { userId, unsubscribed: false, sent: {} };
}

export async function getEmailState(userId: string): Promise<EmailEngagementState> {
  if (!userId) return emptyEmailState('');
  try {
    if (getRedisCredentials()) {
      const raw = await redisCmd(['HGET', EMAIL_STATE_REDIS_KEY, userId]);
      return raw ? { ...emptyEmailState(userId), ...JSON.parse(raw) } : emptyEmailState(userId);
    }
    if (getNeonConnectionString()) {
      const rows = await neonQuery('SELECT v FROM pokemint_kv WHERE namespace = $1 AND k = $2', [
        EMAIL_STATE_NAMESPACE,
        userId,
      ]);
      return rows.length > 0
        ? { ...emptyEmailState(userId), ...JSON.parse(rows[0].v) }
        : emptyEmailState(userId);
    }
  } catch (err) {
    console.warn('getEmailState fallback:', err);
    return emptyEmailState(userId);
  }
  return readLocalEmailStates()[userId] || emptyEmailState(userId);
}

export async function saveEmailState(state: EmailEngagementState): Promise<void> {
  if (!state.userId) return;
  if (getRedisCredentials()) {
    await redisCmd(['HSET', EMAIL_STATE_REDIS_KEY, state.userId, JSON.stringify(state)]);
    return;
  }
  if (getNeonConnectionString()) {
    await neonQuery(
      'INSERT INTO pokemint_kv (namespace, k, v, updated_at) VALUES ($1, $2, $3, $4) ON CONFLICT (namespace, k) DO UPDATE SET v = EXCLUDED.v, updated_at = EXCLUDED.updated_at',
      [EMAIL_STATE_NAMESPACE, state.userId, JSON.stringify(state), Date.now()]
    );
    return;
  }
  const all = readLocalEmailStates();
  all[state.userId] = state;
  writeLocalEmailStates(all);
}

export async function getAllEmailStates(): Promise<Record<string, EmailEngagementState>> {
  const result: Record<string, EmailEngagementState> = {};
  if (getRedisCredentials()) {
    const raw = await redisCmd(['HGETALL', EMAIL_STATE_REDIS_KEY]);
    if (Array.isArray(raw)) {
      for (let i = 0; i + 1 < raw.length; i += 2) {
        try {
          result[raw[i]] = { ...emptyEmailState(raw[i]), ...JSON.parse(raw[i + 1]) };
        } catch {
          // skip malformed
        }
      }
    } else if (raw && typeof raw === 'object') {
      for (const [k, v] of Object.entries(raw)) {
        try {
          result[k] = { ...emptyEmailState(k), ...(typeof v === 'string' ? JSON.parse(v) : v) };
        } catch {
          // skip
        }
      }
    }
    return result;
  }
  if (getNeonConnectionString()) {
    const rows = await neonQuery('SELECT k, v FROM pokemint_kv WHERE namespace = $1', [
      EMAIL_STATE_NAMESPACE,
    ]);
    for (const r of rows) {
      try {
        result[r.k] = { ...emptyEmailState(r.k), ...JSON.parse(r.v) };
      } catch {
        // skip
      }
    }
    return result;
  }
  return readLocalEmailStates();
}

/** Signed, non-expiring token used in 1-click unsubscribe links. */
export function signEmailPrefsToken(userId: string): string {
  return crypto
    .createHmac('sha256', TOKEN_SECRET)
    .update(`email-prefs:${userId}`)
    .digest('hex')
    .slice(0, 32);
}

export function verifyEmailPrefsToken(userId: string, token: string): boolean {
  if (!userId || !token) return false;
  const expected = signEmailPrefsToken(userId);
  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(String(token), 'utf8');
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

/** Permanently removes a user (admin only) along with their email index + email state. */
export async function deleteUserRecord(userId: string): Promise<boolean> {
  const user = await getUserById(userId);
  if (!user) return false;
  const cleanEmail = user.profile.email.trim().toLowerCase();
  if (getRedisCredentials()) {
    await Promise.all([
      redisCmd(['HDEL', 'pokemint:users:v3', userId]),
      redisCmd(['HDEL', 'pokemint:emails:v3', cleanEmail]),
      redisCmd(['HDEL', EMAIL_STATE_REDIS_KEY, userId]),
      redisCmd(['HDEL', 'pokemint:reset_tokens:v3', cleanEmail]),
    ]);
    return true;
  }
  if (getNeonConnectionString()) {
    await neonQuery('DELETE FROM pokemint_kv WHERE namespace = $1 AND k = $2', ['users', userId]);
    await neonQuery('DELETE FROM pokemint_kv WHERE namespace = $1 AND k = $2', ['emails', cleanEmail]);
    await neonQuery('DELETE FROM pokemint_kv WHERE namespace = $1 AND k = $2', [
      EMAIL_STATE_NAMESPACE,
      userId,
    ]);
    return true;
  }
  const store = readLocalStore() as LocalStoreShape & {
    emailStates?: Record<string, EmailEngagementState>;
  };
  delete store.users[userId];
  delete store.emailIndex[cleanEmail];
  if (store.emailStates) delete store.emailStates[userId];
  writeLocalStore(store);
  return true;
}
