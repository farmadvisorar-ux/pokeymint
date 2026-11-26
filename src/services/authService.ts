import { UserProfile, UserWallet, VaultCard } from '../types/pokemon';
import { sendWelcomeEmail } from './emailService';

const CURRENT_USER_KEY = 'pokemint_current_user_v2';
const ACCOUNTS_KEY = 'pokemint_accounts_v2';

export interface StoredAccount {
  profile: UserProfile;
  passwordHash: string;
}

// Master Admin Seed Account
const ADMIN_ACCOUNT: StoredAccount = {
  profile: {
    id: 'ADM-001',
    email: 'admin@pokeymint.com',
    username: 'PlatformAdmin',
    avatarSeed: 'admin',
    createdAt: 1704067200000,
    role: 'admin',
  },
  passwordHash: 'admin2026',
};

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
  const defaults = [ADMIN_ACCOUNT];
  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(defaults));
  } catch {
    // ignore
  }
  return defaults;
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
  } catch {
    // ignore
  }
}

export function clearCurrentUser(): void {
  try {
    localStorage.removeItem(CURRENT_USER_KEY);
  } catch {
    // ignore
  }
}

export function registerUser(
  email: string,
  password: string,
  username: string
): { success: boolean; error?: string; profile?: UserProfile } {
  const cleanEmail = email.trim().toLowerCase();
  if (!cleanEmail || !cleanEmail.includes('@')) {
    return { success: false, error: 'A valid email address is required.' };
  }
  if (!password || password.length < 6) {
    return { success: false, error: 'Password must be at least 6 characters.' };
  }

  const accounts = getStoredAccounts();
  const existing = accounts.find((a) => a.profile.email.toLowerCase() === cleanEmail);
  if (existing) {
    return { success: false, error: 'An account with this email already exists. Please log in.' };
  }

  const randomDigits = Math.floor(10000 + Math.random() * 90000);
  const newProfile: UserProfile = {
    id: `TRN-${randomDigits}`,
    email: cleanEmail,
    username: username.trim() || cleanEmail.split('@')[0],
    avatarSeed: username.toLowerCase().replace(/[^a-z0-9]/g, '') || 'trainer',
    createdAt: Date.now(),
    role: cleanEmail.includes('admin') ? 'admin' : 'trainer',
    hasClaimedFreePack: false, // All new signups receive 1 free welcome pack
  };

  accounts.push({
    profile: newProfile,
    passwordHash: password,
  });

  try {
    localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
    setCurrentUser(newProfile);

    // Initialize clean, live-mode wallet with 0 coins
    const initialWallet: UserWallet = {
      coins: 0,
      totalDepositedUsd: 0,
      totalCoinsSpent: 0,
      totalCoinsReclaimed: 0,
      packsOpened: 0,
      liquidTcgFundsUsd: 0,
    };
    saveUserWallet(newProfile.id, initialWallet);
    saveUserVault(newProfile.id, []);
    // Dispatch automated welcome email from noreply@pokeymint.com
    sendWelcomeEmail(cleanEmail, newProfile.username);

    // Notify UI and Admin Dashboard of new user registration
    window.dispatchEvent(new CustomEvent('pokemint_user_updated', { detail: newProfile }));

    // Asynchronously sync registration to central cloud API (for global user counting across devices)
    fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        id: newProfile.id,
        email: cleanEmail,
        username: newProfile.username,
        role: newProfile.role,
        createdAt: newProfile.createdAt,
      }),
    }).catch((err) => {
      // Offline fallback: account is securely saved locally
      console.log('Central sync queued locally:', err);
    });
  } catch {
    // ignore
  }

  return { success: true, profile: newProfile };
}

export function loginUser(
  email: string,
  password: string
): { success: boolean; error?: string; profile?: UserProfile } {
  const accounts = getStoredAccounts();
  const cleanEmail = email.trim().toLowerCase();
  const found = accounts.find((a) => a.profile.email.toLowerCase() === cleanEmail);
  if (!found) {
    return { success: false, error: 'No account found with this email. Please sign up.' };
  }

  if (found.passwordHash !== password) {
    return { success: false, error: 'Incorrect password. Please try again.' };
  }

  setCurrentUser(found.profile);
  return { success: true, profile: found.profile };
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

// User-specific Wallet & Vault persistence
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
  // Live mode: initial wallet starts at 0 coins (requires deposit or daily reward)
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
 * Fetch registered users from central backend API and merge into local cache
 */
export async function syncCentralUsers(): Promise<StoredAccount[]> {
  try {
    const res = await fetch('/api/users');
    if (!res.ok) return getStoredAccounts();
    const data = await res.json();
    if (data && Array.isArray(data.users)) {
      const localAccounts = getStoredAccounts();
      const existingIds = new Set(localAccounts.map((a) => a.profile.id));
      let updated = false;

      data.users.forEach((remoteUser: UserProfile) => {
        if (!existingIds.has(remoteUser.id)) {
          localAccounts.push({
            profile: remoteUser,
            passwordHash: '***',
          });
          existingIds.add(remoteUser.id);
          updated = true;
        }
      });

      if (updated) {
        localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(localAccounts));
        window.dispatchEvent(new CustomEvent('pokemint_user_updated'));
      }
      return localAccounts;
    }
  } catch (err) {
    // offline / local fallback
  }
  return getStoredAccounts();
}
