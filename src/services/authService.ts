import { AuditLedgerEntry, UserProfile, UserWallet, VaultCard } from '../types/pokemon';
import { sendWelcomeEmail } from './emailService';

const CURRENT_USER_KEY = 'pokemint_current_user_v2';
const ACCOUNTS_KEY = 'pokemint_accounts_v2';
const AUTH_TOKEN_KEY = 'pokemint_auth_token_v3';

export interface StoredAccount {
  profile: UserProfile;
  passwordHash: string;
}

const ADMIN_ACCOUNT: StoredAccount = {
  profile: {
    id: 'ADM-001',
    email: 'admin@pokeymint.com',
    username: 'PlatformAdmin',
    avatarSeed: 'admin',
    createdAt: 1704067200000,
    role: 'admin',
    hasClaimedFreePack: true,
  },
  passwordHash: '***',
};

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch {
    // ignore
  }
}

export function getStoredAccounts(): StoredAccount[] {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fallback
  }
  return [ADMIN_ACCOUNT];
}

function cacheProfileInLocalAccounts(profile: UserProfile): void {
  try {
    const accounts = getStoredAccounts();
    const idx = accounts.findIndex(
      (a) => a.profile.id === profile.id || a.profile.email.toLowerCase() === profile.email.toLowerCase()
    );
    if (idx >= 0) {
      accounts[idx] = { profile, passwordHash: accounts[idx].passwordHash || '***' };
    } else {
      accounts.push({ profile, passwordHash: '***' });
    }
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
  } catch {
    // ignore
  }
}

export function getCurrentUser(): UserProfile | null {
  try {
    const raw = localStorage.getItem(CURRENT_USER_KEY);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch {
    // fallback
  }
  return null;
}

export function setCurrentUser(profile: UserProfile): void {
  try {
    localStorage.setItem(CURRENT_USER_KEY, JSON.stringify(profile));
    cacheProfileInLocalAccounts(profile);
  } catch {
    // ignore
  }
}

export function clearCurrentUser(): void {
  try {
    localStorage.removeItem(CURRENT_USER_KEY);
    localStorage.removeItem(AUTH_TOKEN_KEY);
  } catch {
    // ignore
  }
}

/**
 * Cloud-backed Trainer Registration (POST /api/register)
 */
export async function registerUser(
  email: string,
  password: string,
  username: string
): Promise<{
  success: boolean;
  error?: string;
  profile?: UserProfile;
  wallet?: UserWallet;
  vault?: VaultCard[];
}> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, error: 'A valid email address is required.' };
  }
  if (!password || password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }

  try {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: cleanEmail,
        password,
        username: username.trim() || cleanEmail.split('@')[0],
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success || !data.profile) {
      return {
        success: false,
        error: data?.error || 'Could not create trainer account.',
      };
    }

    const newProfile: UserProfile = data.profile;
    const initialWallet: UserWallet = data.wallet || {
      coins: 0,
      totalDepositedUsd: 0,
      totalCoinsSpent: 0,
      totalCoinsReclaimed: 0,
      packsOpened: 0,
      liquidTcgFundsUsd: 0,
    };
    const initialVault: VaultCard[] = Array.isArray(data.vault) ? data.vault : [];

    if (data.token) {
      setAuthToken(data.token);
    }
    setCurrentUser(newProfile);
    saveUserWallet(newProfile.id, initialWallet);
    saveUserVault(newProfile.id, initialVault);
    sendWelcomeEmail(cleanEmail, newProfile.username);
    window.dispatchEvent(new CustomEvent('pokemint_user_updated', { detail: newProfile }));

    return {
      success: true,
      profile: newProfile,
      wallet: initialWallet,
      vault: initialVault,
    };
  } catch (err: any) {
    return {
      success: false,
      error: 'Unable to connect to registration server. Please check your connection and try again.',
    };
  }
}

/**
 * Cloud-backed Trainer Login (POST /api/login)
 */
export async function loginUser(
  email: string,
  password: string
): Promise<{
  success: boolean;
  error?: string;
  profile?: UserProfile;
  wallet?: UserWallet;
  vault?: VaultCard[];
}> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !password) {
    return { success: false, error: 'Email and password are required.' };
  }

  try {
    const res = await fetch('/api/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: cleanEmail, password }),
    });

    const data = await res.json();
    if (!res.ok || !data.success || !data.profile) {
      return {
        success: false,
        error: data?.error || 'Invalid email or password.',
      };
    }

    const profile: UserProfile = data.profile;
    const wallet: UserWallet = data.wallet || loadUserWallet(profile.id);
    const vault: VaultCard[] = Array.isArray(data.vault) ? data.vault : loadUserVault(profile.id, []);

    if (data.token) {
      setAuthToken(data.token);
    }
    setCurrentUser(profile);
    saveUserWallet(profile.id, wallet);
    saveUserVault(profile.id, vault);
    window.dispatchEvent(new CustomEvent('pokemint_user_updated', { detail: profile }));

    return {
      success: true,
      profile,
      wallet,
      vault,
    };
  } catch {
    return {
      success: false,
      error: 'Unable to reach authentication server. Please try again.',
    };
  }
}

/**
 * Read-only fetch of authoritative user profile, wallet, and vault from Cloud DB (GET /api/sync)
 * Safe on initial page load / refresh so stale localStorage never overwrites cloud balances.
 */
export async function fetchUserSessionFromCloud(
  userId: string
): Promise<{
  notFound?: boolean;
  profile?: UserProfile;
  wallet?: UserWallet;
  vault?: VaultCard[];
} | null> {
  if (!userId) return null;
  try {
    const token = getAuthToken();
    const headers: Record<string, string> = {};
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    const res = await fetch(`/api/sync?userId=${encodeURIComponent(userId)}`, {
      method: 'GET',
      headers,
    });
    if (res.status === 404) {
      return { notFound: true };
    }
    if (!res.ok) return null;
    const data = await res.json();
    if (data?.profile) {
      setCurrentUser(data.profile);
    }
    if (data?.wallet) {
      saveUserWallet(userId, data.wallet);
    }
    if (Array.isArray(data?.vault)) {
      saveUserVault(userId, data.vault);
    }
    return data;
  } catch {
    return null;
  }
}

/**
 * Sync active user profile, gameplay wallet updates, vault cards, and non-deposit ledger events with Cloud DB
 */
export async function syncUserSessionToCloud(
  profile: UserProfile,
  wallet?: UserWallet,
  vault?: VaultCard[],
  ledgerEntry?: Pick<AuditLedgerEntry, 'type' | 'amountCoins' | 'amountUsd' | 'details'>
): Promise<{ profile?: UserProfile; wallet?: UserWallet; vault?: VaultCard[] } | null> {
  try {
    const token = getAuthToken();
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }

    const res = await fetch('/api/sync', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        profile,
        wallet,
        vault,
        ledgerEntry,
      }),
    });

    if (!res.ok) return null;
    const data = await res.json();
    if (data?.token) {
      setAuthToken(data.token);
    }
    if (data?.profile) {
      setCurrentUser(data.profile);
    }
    if (data?.wallet && profile.id) {
      saveUserWallet(profile.id, data.wallet);
    }
    if (Array.isArray(data?.vault) && profile.id) {
      saveUserVault(profile.id, data.vault);
    }
    return data;
  } catch {
    return null;
  }
}

export function markFreePackClaimed(userId: string): void {
  try {
    const accounts = getStoredAccounts();
    const userAcc = accounts.find((a) => a.profile.id === userId);
    if (userAcc) {
      userAcc.profile.hasClaimedFreePack = true;
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    }
    const current = getCurrentUser();
    if (current && current.id === userId) {
      current.hasClaimedFreePack = true;
      setCurrentUser(current);
      window.dispatchEvent(new CustomEvent('pokemint_user_updated'));
    }
  } catch {
    // ignore
  }
}

export function resetUserFreePack(userId: string): void {
  try {
    const accounts = getStoredAccounts();
    const userAcc = accounts.find((a) => a.profile.id === userId);
    if (userAcc) {
      userAcc.profile.hasClaimedFreePack = false;
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    }
    const current = getCurrentUser();
    if (current && current.id === userId) {
      current.hasClaimedFreePack = false;
      setCurrentUser(current);
      window.dispatchEvent(new CustomEvent('pokemint_user_updated'));
    }
  } catch {
    // ignore
  }
}

export function getUserWalletStorageKey(userId: string): string {
  return `pokemint_wallet_${userId}`;
}

export function getUserVaultStorageKey(userId: string): string {
  return `pokemint_vault_${userId}`;
}

export function loadUserWallet(userId: string): UserWallet {
  try {
    const raw = localStorage.getItem(getUserWalletStorageKey(userId));
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore
  }
  return {
    coins: 0,
    totalDepositedUsd: 0,
    totalCoinsSpent: 0,
    totalCoinsReclaimed: 0,
    packsOpened: 0,
    liquidTcgFundsUsd: 0,
  };
}

export function saveUserWallet(userId: string, wallet: UserWallet): void {
  try {
    localStorage.setItem(getUserWalletStorageKey(userId), JSON.stringify(wallet));
  } catch {
    // ignore
  }
}

export function loadUserVault(userId: string, defaultStarterCards: VaultCard[] = []): VaultCard[] {
  try {
    const raw = localStorage.getItem(getUserVaultStorageKey(userId));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return defaultStarterCards;
}

export function saveUserVault(userId: string, vault: VaultCard[]): void {
  try {
    localStorage.setItem(getUserVaultStorageKey(userId), JSON.stringify(vault));
  } catch {
    // ignore
  }
}

/**
 * Fetch registered users & wallet summaries from central backend API
 */
export async function syncCentralUsers(): Promise<StoredAccount[]> {
  try {
    const res = await fetch('/api/users');
    if (!res.ok) return getStoredAccounts();
    const data = await res.json();

    if (data && Array.isArray(data.summaries)) {
      const accounts: StoredAccount[] = data.summaries.map((s: any) => {
        if (s.profile?.id && s.wallet) {
          saveUserWallet(s.profile.id, s.wallet);
        }
        return {
          profile: s.profile,
          passwordHash: '***',
        };
      });
      localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
      window.dispatchEvent(new CustomEvent('pokemint_user_updated'));
      return accounts;
    }
  } catch {
    // offline fallback
  }
  return getStoredAccounts();
}

/**
 * Request a password reset email (6-digit code + 1-click reset link)
 */
export async function requestPasswordReset(email: string): Promise<{
  success: boolean;
  emailSent?: boolean;
  emailConfigured?: boolean;
  message?: string;
  error?: string;
}> {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, error: 'Please enter a valid email address.' };
  }

  try {
    const res = await fetch('/api/password-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'request', email: cleanEmail }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data?.error || 'Could not process reset request.' };
    }
    return {
      success: true,
      emailSent: Boolean(data.emailSent),
      emailConfigured: Boolean(data.emailConfigured),
      message: data.message,
    };
  } catch {
    return {
      success: false,
      error: 'Unable to reach recovery server. Please check your connection and try again.',
    };
  }
}

/**
 * Confirm password reset using either a 6-digit code or 1-click email token
 */
export async function confirmPasswordReset(params: {
  email: string;
  code?: string;
  token?: string;
  newPassword: string;
}): Promise<{
  success: boolean;
  message?: string;
  error?: string;
  profile?: UserProfile;
  wallet?: UserWallet;
  vault?: VaultCard[];
}> {
  const cleanEmail = params.email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, error: 'Valid account email is required.' };
  }
  if (!params.newPassword || params.newPassword.length < 6) {
    return { success: false, error: 'New password must be at least 6 characters.' };
  }

  try {
    const res = await fetch('/api/password-reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'confirm',
        email: cleanEmail,
        code: params.code?.trim() || undefined,
        token: params.token?.trim() || undefined,
        newPassword: params.newPassword,
      }),
    });

    const data = await res.json();
    if (!res.ok || !data.success || !data.profile) {
      return {
        success: false,
        error: data?.error || 'Reset verification failed. Please check your code and try again.',
      };
    }

    const profile: UserProfile = data.profile;
    const wallet: UserWallet = data.wallet || loadUserWallet(profile.id);
    const vault: VaultCard[] = Array.isArray(data.vault)
      ? data.vault
      : loadUserVault(profile.id, []);

    if (data.token) setAuthToken(data.token);
    setCurrentUser(profile);
    saveUserWallet(profile.id, wallet);
    saveUserVault(profile.id, vault);
    window.dispatchEvent(new CustomEvent('pokemint_user_updated', { detail: profile }));

    return {
      success: true,
      message: data.message || 'Password updated!',
      profile,
      wallet,
      vault,
    };
  } catch {
    return {
      success: false,
      error: 'Network error while updating password. Please try again.',
    };
  }
}

/**
 * Authenticated self-service Email Address Change (POST /api/account)
 */
export async function changeAccountEmail(
  currentPassword: string,
  newEmail: string
): Promise<{
  success: boolean;
  profile?: UserProfile;
  message?: string;
  error?: string;
}> {
  const token = getAuthToken();
  if (!token) {
    return { success: false, error: 'Please log in again before changing your email.' };
  }

  try {
    const res = await fetch('/api/account', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: 'change_email',
        currentPassword,
        newEmail: newEmail.trim().toLowerCase(),
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.profile) {
      return { success: false, error: data?.error || 'Could not update email address.' };
    }
    if (data.token) setAuthToken(data.token);
    setCurrentUser(data.profile);
    window.dispatchEvent(new CustomEvent('pokemint_user_updated', { detail: data.profile }));
    return {
      success: true,
      profile: data.profile,
      message: data.message || 'Email address updated!',
    };
  } catch {
    return { success: false, error: 'Unable to reach server. Please try again.' };
  }
}

/**
 * Authenticated self-service Password Change (POST /api/account)
 */
export async function changeAccountPassword(
  currentPassword: string,
  newPassword: string
): Promise<{
  success: boolean;
  message?: string;
  error?: string;
}> {
  const token = getAuthToken();
  if (!token) {
    return { success: false, error: 'Please log in again before changing your password.' };
  }

  try {
    const res = await fetch('/api/account', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: 'change_password',
        currentPassword,
        newPassword,
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data?.error || 'Could not update password.' };
    }
    return { success: true, message: data.message || 'Password updated!' };
  } catch {
    return { success: false, error: 'Unable to reach server. Please try again.' };
  }
}

/**
 * Authenticated Trainer Username Update (POST /api/account)
 */
export async function updateAccountUsername(username: string): Promise<{
  success: boolean;
  profile?: UserProfile;
  message?: string;
  error?: string;
}> {
  const token = getAuthToken();
  if (!token) {
    return { success: false, error: 'Please log in again to update your username.' };
  }

  try {
    const res = await fetch('/api/account', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        action: 'update_username',
        username: username.trim(),
      }),
    });
    const data = await res.json();
    if (!res.ok || !data.success || !data.profile) {
      return { success: false, error: data?.error || 'Could not update username.' };
    }
    setCurrentUser(data.profile);
    window.dispatchEvent(new CustomEvent('pokemint_user_updated', { detail: data.profile }));
    return {
      success: true,
      profile: data.profile,
      message: data.message || 'Username updated!',
    };
  } catch {
    return { success: false, error: 'Unable to reach server. Please try again.' };
  }
}

/**
 * Get authenticated user's marketing & follow-up email subscription status
 */
export async function getAccountEmailPrefs(): Promise<{
  success: boolean;
  subscribed?: boolean;
  newslettersSent?: number;
}> {
  const token = getAuthToken();
  if (!token) return { success: false };
  try {
    const res = await fetch('/api/account', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: 'get_email_prefs' }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) return { success: false };
    return {
      success: true,
      subscribed: Boolean(data.subscribed),
      newslettersSent: Number(data.newslettersSent || 0),
    };
  } catch {
    return { success: false };
  }
}

/**
 * Toggle authenticated user's twice-weekly newsletter & follow-up email subscription
 */
export async function setAccountEmailPrefs(subscribed: boolean): Promise<{
  success: boolean;
  subscribed?: boolean;
  message?: string;
  error?: string;
}> {
  const token = getAuthToken();
  if (!token) return { success: false, error: 'Please log in again.' };
  try {
    const res = await fetch('/api/account', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ action: 'set_email_prefs', subscribed }),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      return { success: false, error: data?.error || 'Could not update email preferences.' };
    }
    return {
      success: true,
      subscribed: Boolean(data.subscribed),
      message: data.message,
    };
  } catch {
    return { success: false, error: 'Unable to reach server. Please try again.' };
  }
}
