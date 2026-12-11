export type CardRarity =
  | 'Common'
  | 'Uncommon'
  | 'Rare Holo'
  | 'Holo Rare'
  | 'Double Rare'
  | 'Ultra Rare'
  | 'Illustration Rare'
  | 'Special Illustration Rare'
  | 'Hyper Rare / Gold'
  | 'Hyper Rare'
  | 'Radiant Rare'
  | 'Secret Rare'
  | 'Promo'
  | (string & {});

export interface CardPrice {
  market?: number;
  low?: number;
  mid?: number;
  high?: number;
}

export interface PokemonCard {
  id: string;
  name: string;
  supertype: string;
  subtypes?: string[];
  hp?: string;
  types?: string[];
  attacks?: Array<{
    name: string;
    cost: string[];
    convertedEnergyCost: number;
    damage: string;
    text: string;
  }>;
  number: string;
  artist?: string;
  rarity: CardRarity;
  flavorText?: string;
  images: {
    small: string;
    large: string;
  };
  tcgplayer?: {
    url?: string;
    marketPrice: number;
  };
  coinSellValue: number;
  setId: string;
  setName: string;
  setLogo?: string;
}

export interface BoosterPack {
  id: string;
  name: string;
  setNumber: string;
  series: string;
  year: number;
  description: string;
  costCoins: number;
  cardCount: number;
  badge: string;
  themeColor: string;
  accentGradient: string;
  featuredPokemon: string;
  packCoverCardId: string;
  maxPayoutUsd?: number;
  tier?: 'standard' | 'high_roller' | 'whale' | 'sovereign';
  tierLabel?: string;
  customPackImage?: string;
  sirRatePercent?: number;
  oddsRating?: string;
  topGrailCards: Array<{
    name: string;
    rarity: string;
    marketValueUsd: number;
    coinValue: number;
  }>;
  cardPool: PokemonCard[];
}

export interface VaultCard {
  instanceId: string;
  card: PokemonCard;
  pulledAt: number;
  isFavorite?: boolean;
}

export interface UserWallet {
  coins: number;
  totalDepositedUsd: number;
  totalCoinsSpent: number;
  totalCoinsReclaimed: number;
  packsOpened: number;
  liquidTcgFundsUsd?: number; // Liquid TCG funds available to spend on coins
}

export interface Transaction {
  id: string;
  type: 'deposit' | 'pack_rip' | 'card_sellback' | 'daily_reward' | 'tcg_funds_converted';
  amountCoins: number;
  amountUsd?: number;
  description: string;
  timestamp: number;
}

export interface LiveDrop {
  id: string;
  cardId?: string;
  trainer: string;
  cardName: string;
  cardImage: string;
  rarity: CardRarity;
  coinValue: number;
  marketPriceUsd: number;
  timeAgo: string;
  setCode?: string;
  packName?: string;
  pulledAt?: number;
  isNew?: boolean;
  tier?: 'sovereign' | 'whale' | 'high_roller' | 'sir';
}

export interface UserProfile {
  id: string; // Unique trainer identifier e.g. "TRN-84920"
  email: string;
  username: string;
  avatarSeed: string;
  createdAt: number;
  role?: 'admin' | 'trainer';
  hasClaimedFreePack?: boolean; // Whether the user has claimed their 1 free welcome pack (worth <= $7.45)
}

export interface LeaderboardTrainer {
  rank: number;
  id: string;
  username: string;
  avatarSeed: string;
  tcgFundsUsd: number;
  totalCards: number;
  packsRipped: number;
  sirCount: number;
  biggestHitUsd?: number;
  bestCardName: string;
  bestCardImage: string;
  isCurrentUser?: boolean;
  badge?: string;
}

export interface AdminEconomySettings {
  minPackCostCoins: number; // e.g. 15,000 coins ($15 min)
  minDepositUsd: number; // e.g. $25 min
  houseProfitMarginPercent: number; // e.g. 92% (heavily in house favor)
  maxPullValueUsd: number; // Highest card pull capped at $350.00
  topHitCardOdds: number; // 1 in N cards (e.g. 1000 for the $350 grail)
  coinsPerDollar: number; // 1,000
  allowGuestMode: boolean; // default false in live mode
  maintenanceMode: boolean;
}

export type CryptoSymbol = 'SOL';

export interface CryptoAsset {
  symbol: CryptoSymbol;
  name: string;
  network: string;
  rateUsd: number;
  depositAddress: string;
  memoTag?: string;
  decimals: number;
  iconColor: string;
  bgGradient: string;
  confirmationsNeeded: number;
  explorerUrlPrefix: string;
}

export interface CryptoGatewaySettings {
  SOL: string;
  lastTestedAt?: number;
}

export interface PaymentGatewaySettings {
  payoutCurrency: string;
  crypto: CryptoGatewaySettings;
  lastTestedAt?: number;
}

export interface AuditLedgerEntry {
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

export interface PaymentReceipt {
  id: string;
  paymentMethod: 'crypto';
  gatewayTransactionId: string;
  amountUsd: number;
  coinsCredited: number;
  bonusCoins: number;
  timestamp: number;
  userEmail: string;
  username: string;
  merchantTarget?: string;
  cryptoSymbol?: CryptoSymbol;
  cryptoAmount?: string;
  cryptoRateUsd?: number;
  cryptoNetwork?: string;
  depositAddress?: string;
  memoTag?: string;
  txHash?: string;
  explorerUrl?: string;
}

