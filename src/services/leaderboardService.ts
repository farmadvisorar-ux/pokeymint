import { LeaderboardTrainer, UserProfile, VaultCard } from '../types/pokemon';
import { getStoredAccounts, getUserWalletStorageKey, getUserVaultStorageKey } from './authService';
import { TRAINER_ROSTER_150 } from '../data/trainerRoster';

export function calculateUserTcgFunds(vault: VaultCard[], liquidFunds: number = 0): number {
  const vaultValue = vault.reduce((sum, item) => sum + (item.card.tcgplayer?.marketPrice || 0.25), 0);
  return Number((vaultValue + liquidFunds).toFixed(2));
}

export function calculateUserSirCount(vault: VaultCard[]): number {
  return vault.filter((item) => {
    const r = item.card.rarity || '';
    const price = item.card.tcgplayer?.marketPrice || 0;
    return (
      r.includes('Special Illustration') ||
      r.includes('Hyper Rare') ||
      r.includes('Secret Rare') ||
      r.includes('Illustration Rare') ||
      price >= 25.00
    );
  }).length;
}

/**
 * Generates sorted global leaderboard dynamically using real registered player accounts,
 * the active player, and the 150 competitive global trainers.
 */
export function getLeaderboard(
  currentUser: UserProfile | null,
  currentVault: VaultCard[],
  currentPacksOpened: number,
  currentLiquidFunds: number = 0
): LeaderboardTrainer[] {
  const accounts = getStoredAccounts();
  const board: LeaderboardTrainer[] = [];

  // Seed board with 150 global trainers
  TRAINER_ROSTER_150.forEach((tr) => {
    board.push({
      rank: 0,
      id: tr.id,
      username: tr.username,
      avatarSeed: tr.avatarSeed,
      tcgFundsUsd: tr.tcgFundsUsd,
      totalCards: tr.totalCards,
      packsRipped: tr.packsRipped,
      sirCount: tr.sirCount,
      biggestHitUsd: tr.biggestHitUsd,
      bestCardName: tr.bestCardName,
      bestCardImage: tr.bestCardImage,
      isCurrentUser: false,
      badge: tr.badge,
    });
  });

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
    const sirCount = calculateUserSirCount(vault);
    let bestCardName = 'None';
    let bestCardImage = 'https://images.pokemontcg.io/back.png';
    let biggestHitUsd = 0;

    if (vault.length > 0) {
      const sorted = [...vault].sort(
        (a, b) => (b.card.tcgplayer?.marketPrice || 0) - (a.card.tcgplayer?.marketPrice || 0)
      );
      bestCardName = sorted[0].card.name;
      bestCardImage = sorted[0].card.images.small || sorted[0].card.images.large;
      biggestHitUsd = sorted[0].card.tcgplayer?.marketPrice || 0;
    }

    // Check if account is already in board, update or push
    const existingIdx = board.findIndex((b) => b.id === acc.profile.id);
    const trainerObj: LeaderboardTrainer = {
      rank: 0,
      id: acc.profile.id,
      username: isCurrent ? `${acc.profile.username} (You)` : acc.profile.username,
      avatarSeed: acc.profile.avatarSeed,
      tcgFundsUsd,
      totalCards: vault.length,
      packsRipped: packsOpened,
      sirCount,
      biggestHitUsd,
      bestCardName,
      bestCardImage,
      isCurrentUser: isCurrent,
      badge: acc.profile.role === 'admin' ? 'Platform Admin' : 'Verified Trainer',
    };

    if (existingIdx !== -1) {
      board[existingIdx] = trainerObj;
    } else {
      board.push(trainerObj);
    }
  });

  // If current user is logged in or guest playing
  if (currentUser && !currentUserIncluded) {
    const tcgFundsUsd = calculateUserTcgFunds(currentVault, currentLiquidFunds);
    const sirCount = calculateUserSirCount(currentVault);
    let bestCardName = 'None';
    let bestCardImage = 'https://images.pokemontcg.io/back.png';
    let biggestHitUsd = 0;

    if (currentVault.length > 0) {
      const sorted = [...currentVault].sort(
        (a, b) => (b.card.tcgplayer?.marketPrice || 0) - (a.card.tcgplayer?.marketPrice || 0)
      );
      bestCardName = sorted[0].card.name;
      bestCardImage = sorted[0].card.images.small || sorted[0].card.images.large;
      biggestHitUsd = sorted[0].card.tcgplayer?.marketPrice || 0;
    }

    board.push({
      rank: 0,
      id: currentUser.id,
      username: `${currentUser.username} (You)`,
      avatarSeed: currentUser.avatarSeed,
      tcgFundsUsd,
      totalCards: currentVault.length,
      packsRipped: currentPacksOpened,
      sirCount,
      biggestHitUsd,
      bestCardName,
      bestCardImage,
      isCurrentUser: true,
      badge: 'Active Challenger',
    });
  }

  // Sort descending by total TCG Funds & Portfolio Value
  board.sort((a, b) => {
    if (b.tcgFundsUsd !== a.tcgFundsUsd) {
      return b.tcgFundsUsd - a.tcgFundsUsd;
    }
    return b.sirCount - a.sirCount;
  });

  return board.map((t, idx) => ({
    ...t,
    rank: idx + 1,
  }));
}

/**
 * Gets user's current rank stats, distance to #1, and gap to next competitor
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
  userSirCount: number;
  nextCompetitor: LeaderboardTrainer | null;
  rank1Leader: LeaderboardTrainer | null;
  gapUsd: number;
  gapToRank1Usd: number;
  isFirstPlace: boolean;
} {
  const board = getLeaderboard(currentUser, vault, packsOpened, liquidFunds);
  const userSirCount = calculateUserSirCount(vault);
  const userFunds = calculateUserTcgFunds(vault, liquidFunds);
  const rank1Leader = board[0] || null;

  if (!currentUser || board.length === 0) {
    return {
      currentRank: board.length || 151,
      totalTrainers: board.length,
      userTcgFunds: userFunds,
      userSirCount,
      nextCompetitor: board[0] || null,
      rank1Leader,
      gapUsd: rank1Leader ? Math.max(0, rank1Leader.tcgFundsUsd - userFunds) : 0,
      gapToRank1Usd: rank1Leader ? Math.max(0, rank1Leader.tcgFundsUsd - userFunds) : 0,
      isFirstPlace: false,
    };
  }

  const userIndex = board.findIndex((t) => t.isCurrentUser);
  if (userIndex === -1) {
    return {
      currentRank: board.length,
      totalTrainers: board.length,
      userTcgFunds: userFunds,
      userSirCount,
      nextCompetitor: board[0] || null,
      rank1Leader,
      gapUsd: rank1Leader ? Math.max(0, rank1Leader.tcgFundsUsd - userFunds) : 0,
      gapToRank1Usd: rank1Leader ? Math.max(0, rank1Leader.tcgFundsUsd - userFunds) : 0,
      isFirstPlace: false,
    };
  }

  const currentRank = userIndex + 1;
  const user = board[userIndex];
  const gapToRank1 = rank1Leader ? Math.max(0, Number((rank1Leader.tcgFundsUsd - user.tcgFundsUsd).toFixed(2))) : 0;

  if (currentRank === 1) {
    return {
      currentRank: 1,
      totalTrainers: board.length,
      userTcgFunds: user.tcgFundsUsd,
      userSirCount: user.sirCount,
      nextCompetitor: board[1] || null,
      rank1Leader: user,
      gapUsd: 0,
      gapToRank1Usd: 0,
      isFirstPlace: true,
    };
  }

  const nextCompetitor = board[userIndex - 1];
  const gapUsd = Number((nextCompetitor.tcgFundsUsd - user.tcgFundsUsd).toFixed(2));

  return {
    currentRank,
    totalTrainers: board.length,
    userTcgFunds: user.tcgFundsUsd,
    userSirCount: user.sirCount,
    nextCompetitor,
    rank1Leader,
    gapUsd: Math.max(0.01, gapUsd),
    gapToRank1Usd: Math.max(0.01, gapToRank1),
    isFirstPlace: false,
  };
}
