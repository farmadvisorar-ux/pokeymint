import { LeaderboardTrainer, UserProfile, VaultCard } from '../types/pokemon';
import { getStoredAccounts, getUserWalletStorageKey, getUserVaultStorageKey } from './authService';

export function calculateUserTcgFunds(vault: VaultCard[], liquidFunds: number = 0): number {
  const vaultValue = vault.reduce((sum, item) => sum + (item.card.tcgplayer?.marketPrice || 0.25), 0);
  return Number((vaultValue + liquidFunds).toFixed(2));
}

/**
 * Generates sorted global leaderboard dynamically using real registered player accounts
 */
export function getLeaderboard(
  currentUser: UserProfile | null,
  currentVault: VaultCard[],
  currentPacksOpened: number,
  currentLiquidFunds: number = 0
): LeaderboardTrainer[] {
  const accounts = getStoredAccounts();
  const board: LeaderboardTrainer[] = [];

  // Track if current active user was included
  let currentUserIncluded = false;

  accounts.forEach((acc) => {
    const isCurrent = currentUser ? acc.profile.id === currentUser.id : false;
    let vault: VaultCard[] = [];
    let packsOpened = 0;
    let liquidFunds = 0;

    if (isCurrent) {
      currentUserIncluded = true;
      vault = currentVault;
      packsOpened = currentPacksOpened;
      liquidFunds = currentLiquidFunds;
    } else {
      try {
        const rawVault = localStorage.getItem(getUserVaultStorageKey(acc.profile.id));
        if (rawVault) vault = JSON.parse(rawVault);
        const rawWallet = localStorage.getItem(getUserWalletStorageKey(acc.profile.id));
        if (rawWallet) {
          const w = JSON.parse(rawWallet);
          packsOpened = w.packsOpened || 0;
          liquidFunds = w.liquidTcgFundsUsd || 0;
        }
      } catch {
        // fallback
      }
    }

    const tcgFundsUsd = calculateUserTcgFunds(vault, liquidFunds);
    let bestCardName = 'None';
    let bestCardImage = 'https://images.pokemontcg.io/back.png';

    if (vault.length > 0) {
      const sorted = [...vault].sort(
        (a, b) => (b.card.tcgplayer?.marketPrice || 0) - (a.card.tcgplayer?.marketPrice || 0)
      );
      bestCardName = sorted[0].card.name;
      bestCardImage = sorted[0].card.images.small;
    }

    board.push({
      rank: 0,
      id: acc.profile.id,
      username: isCurrent ? `${acc.profile.username} (You)` : acc.profile.username,
      avatarSeed: acc.profile.avatarSeed,
      tcgFundsUsd,
      totalCards: vault.length,
      packsRipped: packsOpened,
      bestCardName,
      bestCardImage,
      isCurrentUser: isCurrent,
      badge: acc.profile.role === 'admin' ? 'Platform Admin' : 'Verified Trainer',
    });
  });

  // If current user is logged in but not in accounts list yet
  if (currentUser && !currentUserIncluded) {
    const tcgFundsUsd = calculateUserTcgFunds(currentVault, currentLiquidFunds);
    let bestCardName = 'None';
    let bestCardImage = 'https://images.pokemontcg.io/back.png';
    if (currentVault.length > 0) {
      const sorted = [...currentVault].sort(
        (a, b) => (b.card.tcgplayer?.marketPrice || 0) - (a.card.tcgplayer?.marketPrice || 0)
      );
      bestCardName = sorted[0].card.name;
      bestCardImage = sorted[0].card.images.small;
    }

    board.push({
      rank: 0,
      id: currentUser.id,
      username: `${currentUser.username} (You)`,
      avatarSeed: currentUser.avatarSeed,
      tcgFundsUsd,
      totalCards: currentVault.length,
      packsRipped: currentPacksOpened,
      bestCardName,
      bestCardImage,
      isCurrentUser: true,
      badge: 'Active Player',
    });
  }

  // Sort descending by total TCG Funds
  board.sort((a, b) => b.tcgFundsUsd - a.tcgFundsUsd);

  return board.map((t, idx) => ({
    ...t,
    rank: idx + 1,
  }));
}

/**
 * Gets user's current rank stats and gap to next competitor
 */
export function getUserRankStats(
  currentUser: UserProfile | null,
  vault: VaultCard[],
  packsOpened: number,
  liquidFunds: number = 0
): {
  currentRank: number;
  totalTrainers: number;
  userTcgFunds: number;
  nextCompetitor: LeaderboardTrainer | null;
  gapUsd: number;
  isFirstPlace: boolean;
} {
  const board = getLeaderboard(currentUser, vault, packsOpened, liquidFunds);
  if (!currentUser || board.length === 0) {
    return {
      currentRank: 1,
      totalTrainers: Math.max(1, board.length),
      userTcgFunds: 0,
      nextCompetitor: null,
      gapUsd: 0,
      isFirstPlace: true,
    };
  }

  const userIndex = board.findIndex((t) => t.isCurrentUser);
  if (userIndex === -1) {
    return {
      currentRank: board.length,
      totalTrainers: board.length,
      userTcgFunds: calculateUserTcgFunds(vault, liquidFunds),
      nextCompetitor: board[0] || null,
      gapUsd: 0,
      isFirstPlace: false,
    };
  }

  const currentRank = userIndex + 1;
  const user = board[userIndex];

  if (currentRank === 1) {
    return {
      currentRank: 1,
      totalTrainers: board.length,
      userTcgFunds: user.tcgFundsUsd,
      nextCompetitor: board[1] || null,
      gapUsd: 0,
      isFirstPlace: true,
    };
  }

  const nextCompetitor = board[userIndex - 1];
  const gapUsd = Number((nextCompetitor.tcgFundsUsd - user.tcgFundsUsd).toFixed(2));

  return {
    currentRank,
    totalTrainers: board.length,
    userTcgFunds: user.tcgFundsUsd,
    nextCompetitor,
    gapUsd: Math.max(0.01, gapUsd),
    isFirstPlace: false,
  };
}
