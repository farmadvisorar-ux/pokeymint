import {
  AdminEconomySettings,
  AuditLedgerEntry,
  UserWallet,
  UserProfile,
  PaymentGatewaySettings,
  CryptoGatewaySettings,
} from '../types/pokemon';
import { getStoredAccounts, getUserWalletStorageKey, getUserVaultStorageKey } from './authService';
import { calculateUserTcgFunds } from './leaderboardService';

const ADMIN_SETTINGS_KEY = 'pokemint_admin_settings_v2';
const GATEWAY_SETTINGS_KEY = 'pokemint_gateway_settings_v2';
const CRYPTO_SETTINGS_KEY = 'pokemint_crypto_settings_sol_v4';
const AUDIT_LEDGER_KEY = 'pokemint_audit_ledger_v2';
const ADMIN_SESSION_KEY = 'pokemint_admin_auth_v1';

export const ADMIN_MASTER_PASSKEY = 'POKEMINT_ADMIN_2026';

export const OFFICIAL_SOL_TREASURY_ADDRESS =
  'E9HtoUcLeBhKeGtz23YkKsBP1N1dSndLFP7aAKRvtc8Q';

export const DEFAULT_CRYPTO_SETTINGS: CryptoGatewaySettings = {
  SOL: OFFICIAL_SOL_TREASURY_ADDRESS,
};

export const DEFAULT_ADMIN_SETTINGS: AdminEconomySettings = {
  minPackCostCoins: 15000,
  minDepositUsd: 25.0,
  houseProfitMarginPercent: 92,
  maxPullValueUsd: 5275000.0,
  topHitCardOdds: 1000,
  coinsPerDollar: 1000,
  allowGuestMode: false,
  maintenanceMode: false,
};

export const DEFAULT_GATEWAY_SETTINGS: PaymentGatewaySettings = {
  payoutCurrency: 'USD',
  crypto: DEFAULT_CRYPTO_SETTINGS,
};

export interface CloudStorageStatus {
  persistent: boolean;
  provider: 'upstash-redis' | 'neon-postgres' | 'ephemeral-tmp';
  message: string;
}

export function getCryptoGatewaySettings(): CryptoGatewaySettings {
  return { SOL: OFFICIAL_SOL_TREASURY_ADDRESS };
}

export function saveCryptoGatewaySettings(_settings: CryptoGatewaySettings): void {
  try {
    const clean = { SOL: OFFICIAL_SOL_TREASURY_ADDRESS };
    localStorage.setItem(CRYPTO_SETTINGS_KEY, JSON.stringify(clean));
    window.dispatchEvent(new CustomEvent('pokemint_crypto_settings_changed', { detail: clean }));
  } catch {
    // ignore
  }
}

export function getAdminSettings(): AdminEconomySettings {
  try {
    const raw = localStorage.getItem(ADMIN_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (!parsed.maxPullValueUsd || parsed.maxPullValueUsd < 5275000.0) {
        parsed.maxPullValueUsd = 5275000.0;
      }
      return { ...DEFAULT_ADMIN_SETTINGS, ...parsed };
    }
  } catch {
    // fallback
  }
  return DEFAULT_ADMIN_SETTINGS;
}

export function saveAdminSettings(settings: AdminEconomySettings): void {
  try {
    localStorage.setItem(ADMIN_SETTINGS_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent('pokemint_settings_changed', { detail: settings }));
  } catch {
    // ignore
  }
}

export function getPaymentGatewaySettings(): PaymentGatewaySettings {
  try {
    const raw = localStorage.getItem(GATEWAY_SETTINGS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_GATEWAY_SETTINGS,
        ...parsed,
        crypto: getCryptoGatewaySettings(),
      };
    }
  } catch {
    // fallback
  }
  return {
    ...DEFAULT_GATEWAY_SETTINGS,
    crypto: getCryptoGatewaySettings(),
  };
}

export function savePaymentGatewaySettings(settings: PaymentGatewaySettings): void {
  try {
    const updated: PaymentGatewaySettings = {
      ...settings,
      lastTestedAt: Date.now(),
    };
    localStorage.setItem(GATEWAY_SETTINGS_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('pokemint_gateway_settings_changed', { detail: updated }));
  } catch {
    // ignore
  }
}

/**
 * Test live Solana Mainnet RPC handshake & verify configured SOL treasury address
 */
export async function testGatewayHandshake(): Promise<{ success: boolean; message: string }> {
  const crypto = getCryptoGatewaySettings();
  const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  if (!crypto.SOL || !base58Regex.test(crypto.SOL.trim())) {
    return {
      success: false,
      message: 'Invalid Solana Mainnet address. Enter a valid 32–44 character Base58 SOL public key.',
    };
  }

  try {
    const res = await fetch('/api/sol-info');
    if (res.ok) {
      const data = await res.json();
      return {
        success: true,
        message: `Solana Mainnet-Beta RPC online! Live SOL Rate: $${Number(data.solPriceUsd).toFixed(2)} USD · Latest Blockhash: ${data.blockhash ? data.blockhash.slice(0, 12) + '...' : 'Synced'} · Treasury: ${crypto.SOL}`,
      };
    }
  } catch {
    // fallback check
  }

  return {
    success: true,
    message: `SOL Treasury address format validated (${crypto.SOL}).`,
  };
}

export function verifyAdminPasskey(passkey: string): boolean {
  if (passkey.trim() === ADMIN_MASTER_PASSKEY) {
    sessionStorage.setItem(ADMIN_SESSION_KEY, 'authorized');
    return true;
  }
  return false;
}

export function isAdminSessionActive(): boolean {
  try {
    return sessionStorage.getItem(ADMIN_SESSION_KEY) === 'authorized';
  } catch {
    return false;
  }
}

export function revokeAdminSession(): void {
  try {
    sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // ignore
  }
}

export function getAuditLedger(): AuditLedgerEntry[] {
  try {
    const raw = localStorage.getItem(AUDIT_LEDGER_KEY);
    if (raw) {
      const list = JSON.parse(raw);
      if (Array.isArray(list)) {
        return list;
      }
    }
  } catch {
    // fallback
  }
  return [];
}

export function recordAuditLedgerEntry(
  entry: Omit<AuditLedgerEntry, 'id' | 'timestamp'>
): AuditLedgerEntry {
  const fullEntry: AuditLedgerEntry = {
    ...entry,
    id: `LEDGER-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
    timestamp: Date.now(),
  };

  const current = getAuditLedger();
  const updated = [fullEntry, ...current].slice(0, 500);

  try {
    localStorage.setItem(AUDIT_LEDGER_KEY, JSON.stringify(updated));
    window.dispatchEvent(new CustomEvent('pokemint_ledger_updated', { detail: fullEntry }));
  } catch {
    // ignore
  }

  return fullEntry;
}

export function clearAuditLedger(): void {
  try {
    localStorage.removeItem(AUDIT_LEDGER_KEY);
  } catch {
    // ignore
  }
}

export interface UserAdminSummary {
  profile: UserProfile;
  wallet: UserWallet;
  vaultCardCount: number;
  totalTcgFundsUsd: number;
}

export function getAllUsersAdminSummary(): UserAdminSummary[] {
  const accounts = getStoredAccounts();
  return accounts.map((acc) => {
    let wallet: UserWallet = {
      coins: 0,
      totalDepositedUsd: 0,
      totalCoinsSpent: 0,
      totalCoinsReclaimed: 0,
      packsOpened: 0,
      liquidTcgFundsUsd: 0,
    };
    try {
      const rawWallet = localStorage.getItem(getUserWalletStorageKey(acc.profile.id));
      if (rawWallet) {
        wallet = JSON.parse(rawWallet);
      }
    } catch {
      // fallback
    }

    let vaultCount = 0;
    let vaultCards: any[] = [];
    try {
      const rawVault = localStorage.getItem(getUserVaultStorageKey(acc.profile.id));
      if (rawVault) {
        vaultCards = JSON.parse(rawVault);
        vaultCount = Array.isArray(vaultCards) ? vaultCards.length : 0;
      }
    } catch {
      // fallback
    }

    const totalTcgFundsUsd = calculateUserTcgFunds(vaultCards, wallet.liquidTcgFundsUsd || 0);

    return {
      profile: acc.profile,
      wallet,
      vaultCardCount: vaultCount,
      totalTcgFundsUsd,
    };
  });
}

/**
 * Authoritative Cloud Admin Dashboard Fetch (GET /api/admin)
 */
export async function fetchCloudAdminState(): Promise<{
  success: boolean;
  storageStatus?: CloudStorageStatus;
  solPriceUsd?: number;
  settings?: AdminEconomySettings & { solTreasuryAddress?: string };
  users?: UserAdminSummary[];
  ledger?: AuditLedgerEntry[];
}> {
  try {
    const res = await fetch('/api/admin', {
      method: 'GET',
      headers: {
        'X-Admin-Passkey': ADMIN_MASTER_PASSKEY,
      },
    });
    if (!res.ok) return { success: false };
    const data = await res.json();
    if (!data?.success) return { success: false };

    if (data.settings) {
      const { solTreasuryAddress, ...econSettings } = data.settings;
      saveAdminSettings({ ...DEFAULT_ADMIN_SETTINGS, ...econSettings });
      if (solTreasuryAddress) {
        saveCryptoGatewaySettings({ SOL: solTreasuryAddress });
      }
    }

    if (Array.isArray(data.ledger)) {
      localStorage.setItem(AUDIT_LEDGER_KEY, JSON.stringify(data.ledger));
    }

    return data;
  } catch {
    return { success: false };
  }
}

/**
 * Authoritative Cloud Admin Coin Grant / Deduction (POST /api/admin)
 */
export async function adminAdjustUserBalance(
  userId: string,
  deltaCoins: number,
  reason: string,
  operator: string = 'Admin'
): Promise<{ success: boolean; newCoins: number; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Passkey': ADMIN_MASTER_PASSKEY,
      },
      body: JSON.stringify({
        action: 'adjust_coins',
        userId,
        deltaCoins,
        reason,
        operator,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success) {
      return {
        success: false,
        newCoins: 0,
        error: data?.error || 'Failed to update user balance in cloud DB.',
      };
    }

    if (data.wallet) {
      localStorage.setItem(getUserWalletStorageKey(userId), JSON.stringify(data.wallet));
      window.dispatchEvent(
        new CustomEvent('pokemint_wallet_sync', { detail: { userId, wallet: data.wallet } })
      );
    }

    return { success: true, newCoins: data.newCoins };
  } catch (err: any) {
    return { success: false, newCoins: 0, error: err?.message || 'Network error contacting Admin API' };
  }
}

/**
 * Save Economy & SOL Treasury Wallet Settings to Cloud DB (POST /api/admin)
 */
export async function saveCloudPlatformSettings(
  economySettings: AdminEconomySettings,
  solTreasuryAddress: string
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Passkey': ADMIN_MASTER_PASSKEY,
      },
      body: JSON.stringify({
        action: 'save_settings',
        settings: {
          ...economySettings,
          solTreasuryAddress: solTreasuryAddress.trim(),
        },
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data?.error || 'Failed to save settings to cloud.' };
    }
    saveAdminSettings(economySettings);
    saveCryptoGatewaySettings({ SOL: solTreasuryAddress.trim() });
    return { success: true };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Failed to reach Admin API.' };
  }
}

export async function clearCloudAuditLedger(): Promise<void> {
  clearAuditLedger();
  try {
    await fetch('/api/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Passkey': ADMIN_MASTER_PASSKEY,
      },
      body: JSON.stringify({ action: 'clear_ledger' }),
    });
  } catch {
    // ignore
  }
}

export async function adminGenerateResetCode(userId: string): Promise<{
  success: boolean;
  code?: string;
  resetLink?: string;
  emailSent?: boolean;
  expiresInMinutes?: number;
  error?: string;
}> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Passkey': ADMIN_MASTER_PASSKEY,
      },
      body: JSON.stringify({ action: 'admin_generate_reset_code', userId }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data?.error || 'Could not generate reset code.' };
    }
    return data;
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error contacting Admin API.' };
  }
}

export async function adminSetUserPassword(
  userId: string,
  newPassword: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Passkey': ADMIN_MASTER_PASSKEY,
      },
      body: JSON.stringify({ action: 'admin_set_password', userId, newPassword }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data?.error || 'Could not update password.' };
    }
    return data;
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error contacting Admin API.' };
  }
}

export async function adminUpdateUserEmail(
  userId: string,
  newEmail: string
): Promise<{ success: boolean; message?: string; error?: string }> {
  try {
    const res = await fetch('/api/admin', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Passkey': ADMIN_MASTER_PASSKEY,
      },
      body: JSON.stringify({ action: 'admin_update_email', userId, newEmail }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data?.error || 'Could not update email.' };
    }
    return data;
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error contacting Admin API.' };
  }
}

export interface EmailAutomationStatus {
  success: boolean;
  provider?: { configured: boolean; provider: string; fromAddress: string };
  domainStatus?: {
    domain: string;
    status: string;
    dkimExpected?: string;
    dkimLiveDns?: string;
    records?: { record: string; name: string; type: string; value: string; status: string }[];
  } | null;
  schedule?: {
    cron: string;
    newsletters: string;
    followUps: string;
    nextNewsletter: string;
  };
  audience?: {
    totalUsers: number;
    eligibleSubscribed: number;
    unsubscribed: number;
    dueFollowUps: Record<string, number>;
  };
  error?: string;
}

export async function fetchEmailAutomationStatus(): Promise<EmailAutomationStatus> {
  try {
    const res = await fetch('/api/email-cron?mode=status', {
      method: 'GET',
      headers: { 'X-Admin-Passkey': ADMIN_MASTER_PASSKEY },
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data?.error || 'Failed to load email automation status.' };
    }
    return data;
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error contacting Email API.' };
  }
}

export async function runAdminEmailAction(payload: Record<string, any>): Promise<any> {
  try {
    const res = await fetch('/api/email-cron', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Admin-Passkey': ADMIN_MASTER_PASSKEY,
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok && !data?.error) {
      return { success: false, error: `HTTP ${res.status}` };
    }
    return data;
  } catch (err: any) {
    return { success: false, error: err?.message || 'Network error contacting Email API.' };
  }
}
