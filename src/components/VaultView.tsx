import React, { useState, useMemo } from 'react';
import { VaultCard, PokemonCard, CardRarity } from '../types/pokemon';
import {
  BookOpen,
  Coins,
  Sparkles,
  Trash2,
  Eye,
  Star,
  Filter,
  Crown,
  Zap,
  Gem,
  Circle,
  Search,
  X,
  Trophy,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Package,
} from 'lucide-react';
import { sound } from '../utils/audio';
import { BOOSTER_PACKS } from '../services/pokemonTcgApi';

interface VaultViewProps {
  vault: VaultCard[];
  onSellCard: (instanceId: string, card: PokemonCard) => void;
  onBatchSell: (instanceIds: string[], cards: PokemonCard[]) => void;
  onInspectCard: (card: PokemonCard) => void;
  onToggleFavorite: (instanceId: string) => void;
  onOpenPacks: () => void;
  onOpenCoinStore?: () => void;
  onOpenLeaderboard?: () => void;
}

interface RarityVisualConfig {
  tier: 'grail' | 'ultra' | 'holo' | 'uncommon' | 'common';
  label: string;
  shortTag: string;
  borderColor: string;
  imageBorderColor: string;
  badgeBg: string;
  badgeIcon: React.FC<{ className?: string }>;
  tagColor: string;
  glowShadow: string;
}

export function getRarityConfig(rarity: CardRarity | string): RarityVisualConfig {
  const r = (rarity || '').toLowerCase();

  // 1. Holy Grail, Special Illustration Rare (SIR), Hyper Rare / Gold, Secret Rare
  if (
    r.includes('special illustration') ||
    r.includes('hyper rare') ||
    r.includes('secret') ||
    r.includes('gold')
  ) {
    return {
      tier: 'grail',
      label: 'Grail / SIR',
      shortTag: 'GRAIL',
      borderColor: 'border-amber-400/90 hover:border-amber-300',
      imageBorderColor: 'border-amber-400/80',
      badgeBg: 'bg-gradient-to-r from-amber-500 via-rose-500 to-amber-400 text-slate-950 font-black shadow-lg shadow-amber-500/30',
      badgeIcon: Crown,
      tagColor: 'text-amber-400 font-bold',
      glowShadow: 'shadow-lg shadow-amber-950/40 hover:shadow-amber-500/20 ring-1 ring-amber-400/30',
    };
  }

  // 2. Ultra Rare, Double Rare (ex, VMAX, VSTAR, V)
  if (
    r.includes('ultra rare') ||
    r.includes('double rare') ||
    r.includes('vmax') ||
    r.includes('vstar') ||
    r.includes('ex')
  ) {
    return {
      tier: 'ultra',
      label: 'Ultra Rare',
      shortTag: 'ULTRA',
      borderColor: 'border-purple-500/80 hover:border-purple-400',
      imageBorderColor: 'border-purple-500/70',
      badgeBg: 'bg-purple-600 text-white font-black shadow-md shadow-purple-600/40',
      badgeIcon: Zap,
      tagColor: 'text-purple-400 font-semibold',
      glowShadow: 'shadow-md shadow-purple-950/30 hover:shadow-purple-500/20 ring-1 ring-purple-500/20',
    };
  }

  // 3. Rare Holo & Illustration Rare (IR)
  if (r.includes('illustration rare') || r.includes('rare holo') || r.includes('holo')) {
    return {
      tier: 'holo',
      label: 'Rare Holo',
      shortTag: 'HOLO',
      borderColor: 'border-cyan-500/70 hover:border-cyan-400',
      imageBorderColor: 'border-cyan-500/60',
      badgeBg: 'bg-cyan-600 text-white font-bold shadow-md shadow-cyan-600/30',
      badgeIcon: Sparkles,
      tagColor: 'text-cyan-400 font-semibold',
      glowShadow: 'shadow-md shadow-cyan-950/20 hover:shadow-cyan-500/15 ring-1 ring-cyan-500/20',
    };
  }

  // 4. Uncommon
  if (r.includes('uncommon')) {
    return {
      tier: 'uncommon',
      label: 'Uncommon',
      shortTag: 'UNC',
      borderColor: 'border-emerald-700/60 hover:border-emerald-600',
      imageBorderColor: 'border-emerald-700/50',
      badgeBg: 'bg-emerald-950/90 text-emerald-300 border border-emerald-600/60 font-bold',
      badgeIcon: Gem,
      tagColor: 'text-emerald-400',
      glowShadow: 'hover:shadow-emerald-950/30',
    };
  }

  // 5. Common
  return {
    tier: 'common',
    label: 'Common',
    shortTag: 'COM',
    borderColor: 'border-slate-800 hover:border-slate-700',
    imageBorderColor: 'border-slate-800',
    badgeBg: 'bg-slate-800 text-slate-400 border border-slate-700 font-medium',
    badgeIcon: Circle,
    tagColor: 'text-slate-400',
    glowShadow: '',
  };
}

export const VaultView: React.FC<VaultViewProps> = ({
  vault,
  onSellCard,
  onBatchSell,
  onInspectCard,
  onToggleFavorite,
  onOpenPacks,
  onOpenCoinStore,
  onOpenLeaderboard,
}) => {
  const [filterRarity, setFilterRarity] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'market' | 'coins' | 'newest' | 'name'>('market');
  const [isBreakdownExpanded, setIsBreakdownExpanded] = useState<boolean>(false);

  // Collection Completion Calculations across all Booster Pack pools
  const {
    totalAvailableCards,
    uniqueCollectedCount,
    completionPercentage,
    packStats,
    remainingCount,
  } = useMemo(() => {
    // Unique card pools across all booster packs
    const cardPoolMap = new Map<string, PokemonCard>();
    const vaultCardIds = new Set<string>();
    vault.forEach((item) => {
      vaultCardIds.add(item.card.id);
    });

    const packs = BOOSTER_PACKS.map((pack) => {
      const packCardMap = new Map<string, PokemonCard>();
      pack.cardPool.forEach((card) => {
        if (!cardPoolMap.has(card.id)) {
          cardPoolMap.set(card.id, card);
        }
        if (!packCardMap.has(card.id)) {
          packCardMap.set(card.id, card);
        }
      });

      const totalInPack = packCardMap.size;
      let collectedInPack = 0;
      packCardMap.forEach((_, id) => {
        if (vaultCardIds.has(id)) {
          collectedInPack++;
        }
      });

      const percent = totalInPack > 0 ? Math.round((collectedInPack / totalInPack) * 100) : 0;

      return {
        id: pack.id,
        name: pack.name,
        series: pack.series,
        badge: pack.badge,
        themeColor: pack.themeColor,
        totalInPack,
        collectedInPack,
        percent,
        isCompleted: collectedInPack === totalInPack && totalInPack > 0,
      };
    });

    const totalAvailable = cardPoolMap.size;
    let collectedCount = 0;
    cardPoolMap.forEach((_, id) => {
      if (vaultCardIds.has(id)) {
        collectedCount++;
      }
    });

    const pct = totalAvailable > 0 ? (collectedCount / totalAvailable) * 100 : 0;
    const remaining = Math.max(0, totalAvailable - collectedCount);

    return {
      totalAvailableCards: totalAvailable,
      uniqueCollectedCount: collectedCount,
      completionPercentage: pct,
      packStats: packs,
      remainingCount: remaining,
    };
  }, [vault]);

  const rankBadge = useMemo(() => {
    if (completionPercentage >= 100) {
      return { label: 'Master Set Complete', icon: Crown, color: 'text-amber-300', bg: 'bg-amber-500/20 border-amber-500/40 text-amber-300' };
    }
    if (completionPercentage >= 75) {
      return { label: 'Elite Master Collector', icon: Crown, color: 'text-purple-300', bg: 'bg-purple-500/20 border-purple-500/40 text-purple-300' };
    }
    if (completionPercentage >= 50) {
      return { label: 'Gym Leader Tier', icon: Zap, color: 'text-amber-400', bg: 'bg-amber-500/20 border-amber-500/40 text-amber-400' };
    }
    if (completionPercentage >= 25) {
      return { label: 'Trainer Collector', icon: Sparkles, color: 'text-cyan-300', bg: 'bg-cyan-500/20 border-cyan-500/40 text-cyan-300' };
    }
    if (completionPercentage > 0) {
      return { label: 'Novice Collector', icon: BookOpen, color: 'text-emerald-300', bg: 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300' };
    }
    return { label: 'Binder Empty', icon: BookOpen, color: 'text-slate-400', bg: 'bg-slate-800 border-slate-700 text-slate-400' };
  }, [completionPercentage]);

  // Filter vault items
  const filteredVault = vault.filter((item) => {
    // Search query filter (matches name, set name, number, types)
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const nameMatch = item.card.name.toLowerCase().includes(q);
      const setMatch = item.card.setName.toLowerCase().includes(q);
      const numMatch = item.card.number.toLowerCase().includes(q);
      const typeMatch = item.card.types?.some((t) => t.toLowerCase().includes(q));
      if (!nameMatch && !setMatch && !numMatch && !typeMatch) {
        return false;
      }
    }

    // Rarity tier filter
    if (filterRarity === 'all') return true;
    const config = getRarityConfig(item.card.rarity);
    if (filterRarity === 'grails') return config.tier === 'grail';
    if (filterRarity === 'ultras') return config.tier === 'ultra';
    if (filterRarity === 'holos') return config.tier === 'holo';
    if (filterRarity === 'uncommon') return config.tier === 'uncommon';
    if (filterRarity === 'common') return config.tier === 'common';
    if (filterRarity === 'favorites') return !!item.isFavorite;
    return true;
  });

  // Sort vault items
  const sortedVault = [...filteredVault].sort((a, b) => {
    if (sortBy === 'market') {
      return (b.card.tcgplayer?.marketPrice || 0) - (a.card.tcgplayer?.marketPrice || 0);
    }
    if (sortBy === 'coins') {
      return b.card.coinSellValue - a.card.coinSellValue;
    }
    if (sortBy === 'newest') {
      return b.pulledAt - a.pulledAt;
    }
    return a.card.name.localeCompare(b.card.name);
  });

  // Metrics
  const totalMarketValue = vault.reduce(
    (sum, item) => sum + (item.card.tcgplayer?.marketPrice || 1),
    0
  );
  const totalCoinValue = vault.reduce((sum, item) => sum + item.card.coinSellValue, 0);

  // Duplicates & Commons batch sell calculations
  const nonHoloItems = vault.filter(
    (i) => i.card.rarity === 'Common' || i.card.rarity === 'Uncommon'
  );
  const nonHoloCoins = nonHoloItems.reduce((sum, i) => sum + i.card.coinSellValue, 0);

  const handleSellNonHolos = () => {
    if (nonHoloItems.length === 0) return;
    sound.playCoins();
    onBatchSell(
      nonHoloItems.map((i) => i.instanceId),
      nonHoloItems.map((i) => i.card)
    );
  };

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-6 pb-20">
      {/* Enterprise Cloud Custody Vault Header */}
      <div className="enterprise-command-deck rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-4 relative overflow-hidden">
        <span className="pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t border-l border-[#CCFF00]/60" />
        <span className="pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t border-r border-[#CCFF00]/60" />
        <div className="relative z-10">
          <div className="flex items-center gap-2 text-[11px] font-mono font-black uppercase tracking-widest text-[#CCFF00]">
            <BookOpen className="w-3.5 h-3.5" />
            <span>SYS.CUSTODY // 256-BIT CLOUD COLLECTION VAULT</span>
          </div>
          <h1 className="text-2xl md:text-4xl font-black text-white uppercase tracking-tight font-display mt-1">
            Cloud Custody Card Vault
          </h1>
          <p className="text-xs text-slate-300 mt-1 max-w-2xl">
            Authenticated digital collectibles synchronized to persistent cloud custody. Liquidate any asset instantaneously at 100% fair-market PokéCoin credit.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          {onOpenLeaderboard && (
            <button
              onClick={onOpenLeaderboard}
              className="flex items-center gap-1.5 bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 text-amber-300 font-bold px-3.5 py-2 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>Leaderboard Standings</span>
            </button>
          )}

          {onOpenCoinStore && (
            <button
              onClick={onOpenCoinStore}
              className="flex items-center gap-1.5 bg-[#14F195]/10 hover:bg-[#14F195]/20 border border-[#14F195]/40 text-[#14F195] font-bold px-3.5 py-2 rounded-xl text-xs transition-colors cursor-pointer"
            >
              <Coins className="w-3.5 h-3.5 text-[#14F195]" />
              <span>Convert TCG Funds</span>
            </button>
          )}

          {vault.length === 0 && (
            <button
              onClick={onOpenPacks}
              className="lastpack-btn-lime flex items-center gap-2 px-4 py-2 rounded-xl text-xs uppercase tracking-wider shadow-lg transition-transform active:scale-95 whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 fill-current" />
              <span>Rip Packs to Collect Cards</span>
            </button>
          )}
        </div>
      </div>

      {/* Explainer Banner: What Selling Cards Actually Does */}
      <div className="p-4 rounded-2xl obsidian-panel border-amber-400/30 flex items-start gap-3">
        <Coins className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs space-y-1">
          <h4 className="font-bold text-amber-300">
            How Card Sell-Back Works on PokéMint
          </h4>
          <p className="text-slate-300 leading-relaxed text-[11px]">
            When you sell cards from your digital vault, you receive <strong className="text-[#CCFF00]">PokéCoins</strong> added directly to your account balance to unlock and rip more booster packs. <span className="text-slate-400">All items are 100% digital collectibles (no physical cards are shipped) and PokéCoins are non-redeemable for cash or fiat currency.</span>
          </p>
        </div>
      </div>

      {/* COLLECTION COMPLETION PROGRESS BAR & SET MASTERY */}
      <div className="p-5 md:p-6 rounded-3xl obsidian-panel border-amber-400/25 space-y-4">
        {/* Top Header & Percentage Readout */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black text-white font-display">
                  Collection Completion
                </h3>
                <span
                  className={`text-[10px] font-mono font-bold px-2.5 py-0.5 rounded-full border flex items-center gap-1 ${rankBadge.bg}`}
                >
                  <rankBadge.icon className="w-3 h-3" />
                  <span>{rankBadge.label}</span>
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                <span className="text-amber-400 font-bold font-mono">{uniqueCollectedCount}</span> unique Pokémon cards collected out of{' '}
                <span className="text-white font-bold font-mono">{totalAvailableCards}</span> total across all Booster Pack pools.
                {remainingCount > 0 ? (
                  <span className="text-slate-500 ml-1">({remainingCount} cards remaining to complete Master Set)</span>
                ) : (
                  <span className="text-emerald-400 font-bold ml-1">★ Full Master Set Completed!</span>
                )}
              </p>
            </div>
          </div>

          <div className="flex items-baseline gap-2 self-start sm:self-auto bg-slate-950/80 px-4 py-2 rounded-xl border border-slate-800">
            <span className="text-2xl md:text-3xl font-black font-mono text-amber-400 tabular-nums">
              {completionPercentage.toFixed(1)}%
            </span>
            <span className="text-xs font-mono text-slate-400">
              Master Set
            </span>
          </div>
        </div>

        {/* Master Progress Bar */}
        <div className="space-y-1.5">
          <div className="relative w-full h-3.5 bg-black/70 rounded-full overflow-hidden border border-white/10 p-0.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 via-[#CCFF00] to-[#14F195] transition-all duration-700 ease-out shadow-lg shadow-[#CCFF00]/20 relative overflow-hidden progress-shimmer"
              style={{ width: `${Math.max(completionPercentage > 0 ? 1.5 : 0, Math.min(100, completionPercentage))}%` }}
            >
              {completionPercentage > 0 && completionPercentage < 100 && (
                <div className="absolute right-0 top-0 bottom-0 w-2 bg-white/70 rounded-full animate-pulse shadow-sm" />
              )}
            </div>
          </div>

          <div className="flex justify-between items-center text-[10px] text-slate-500 font-mono px-0.5">
            <span>0% (Beginner)</span>
            <span>25% (Novice)</span>
            <span>50% (Trainer)</span>
            <span>75% (Gym Leader)</span>
            <span className={completionPercentage >= 100 ? 'text-amber-400 font-bold' : ''}>100% (Master Set)</span>
          </div>
        </div>

        {/* Breakdown Accordion Toggle */}
        <div className="pt-2 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <Package className="w-4 h-4 text-amber-400" />
            <span>Set Breakdown: <strong>{packStats.filter((p) => p.isCompleted).length} of {packStats.length}</strong> Booster Packs fully mastered</span>
          </div>

          <button
            onClick={() => {
              setIsBreakdownExpanded((prev) => !prev);
              sound.playCardFlip();
            }}
            className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 hover:text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
          >
            <span>{isBreakdownExpanded ? 'Hide Pack Breakdown' : 'Show Pack-by-Pack Progress'}</span>
            {isBreakdownExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Collapsible Pack-by-Pack Progress Grid */}
        {isBreakdownExpanded && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 animate-in fade-in-50 duration-200">
            {packStats.map((pack) => (
              <div
                key={pack.id}
                className="p-3 bg-slate-950/70 border border-slate-800/90 rounded-xl space-y-2 hover:border-slate-700 transition-colors"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h5 className="text-xs font-bold text-white truncate" title={pack.name}>
                      {pack.name}
                    </h5>
                    <span className="text-[10px] text-slate-500 block truncate">
                      {pack.series}
                    </span>
                  </div>

                  {pack.isCompleted ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-[10px] font-bold border border-emerald-500/30 flex items-center gap-1 shrink-0">
                      <CheckCircle2 className="w-3 h-3" />
                      100%
                    </span>
                  ) : (
                    <span className="font-mono text-xs font-bold text-amber-400 tabular-nums shrink-0">
                      {pack.percent}%
                    </span>
                  )}
                </div>

                {/* Pack Progress Bar */}
                <div className="w-full h-1.5 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      pack.isCompleted
                        ? 'bg-emerald-400'
                        : 'bg-gradient-to-r from-amber-500 to-amber-300'
                    }`}
                    style={{ width: `${Math.max(pack.percent > 0 ? 4 : 0, Math.min(100, pack.percent))}%` }}
                  />
                </div>

                <div className="flex items-center justify-between text-[11px] pt-1">
                  <span className="text-slate-400 font-mono">
                    {pack.collectedInPack} / {pack.totalInPack} cards
                  </span>

                  <button
                    onClick={() => {
                      setSearchQuery(pack.name.split(':')[0]);
                      sound.playCardFlip();
                    }}
                    className="text-[10px] text-amber-400/90 hover:text-amber-300 hover:underline font-semibold"
                  >
                    Filter in Vault
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* KPI Cards Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl obsidian-panel">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Total Cards Owned</span>
          <span className="text-2xl font-mono font-black text-white tabular-nums mt-0.5 block">
            {vault.length.toLocaleString()}
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">
            Total cards in digital vault
          </span>
        </div>

        <div className="p-4 rounded-2xl obsidian-panel">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Unique Cards Collected</span>
          <div className="flex items-baseline gap-1.5 mt-0.5">
            <span className="text-2xl font-mono font-black text-amber-400 tabular-nums">
              {uniqueCollectedCount}
            </span>
            <span className="text-xs font-mono text-slate-500">
              / {totalAvailableCards} ({completionPercentage.toFixed(0)}%)
            </span>
          </div>
          <span className="text-[11px] text-slate-500 block mt-0.5">
            Booster pack pools mastery
          </span>
        </div>

        <div className="p-4 rounded-2xl obsidian-panel">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">Reference Catalog Value</span>
          <span className="text-2xl font-mono font-black text-[#14F195] tabular-nums mt-0.5 block">
            $
            {totalMarketValue.toLocaleString('en-US', {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
          <span className="text-[11px] text-slate-500 block mt-0.5">
            TCG reference estimate (USD)
          </span>
        </div>

        <div className="p-4 rounded-2xl obsidian-panel border-[#CCFF00]/30">
          <span className="text-[11px] font-bold uppercase tracking-wider text-[#CCFF00] block">Reclaimable PokéCoins</span>
          <div className="flex items-center gap-1.5 text-2xl font-mono font-black text-[#CCFF00] tabular-nums mt-0.5">
            <Coins className="w-5 h-5 fill-current text-[#CCFF00] shrink-0" />
            <span className="truncate">{totalCoinValue.toLocaleString()}</span>
          </div>
          <span className="text-[11px] text-slate-400 block mt-0.5">
            100% instant sell-back credit
          </span>
        </div>
      </div>

      {/* Rarity Color Legend Bar for Instant Visual Scannability */}
      <div className="p-3.5 obsidian-panel rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-1.5 text-slate-400 font-medium">
          <span>Rarity Indicator Guide:</span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-[11px]">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-gradient-to-r from-amber-400 to-rose-500 ring-2 ring-amber-400/40" />
            <span className="font-bold text-amber-300">Grail & SIR</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-purple-500 ring-2 ring-purple-500/40" />
            <span className="font-bold text-purple-300">Ultra Rare (ex/V)</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 ring-2 ring-cyan-400/40" />
            <span className="font-bold text-cyan-300">Rare Holo & IR</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ring-1 ring-emerald-500/30" />
            <span className="text-emerald-400">Uncommon</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-slate-600" />
            <span className="text-slate-400">Common</span>
          </div>
        </div>
      </div>

      {/* Search Bar for Filtering by Pokémon Name, Set, or Number */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 obsidian-panel rounded-2xl">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search your vault by Pokémon name (e.g. Charizard), set (e.g. 151), or #number..."
            className="w-full bg-black/60 border border-white/15 rounded-xl pl-10 pr-9 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-[#CCFF00] transition-colors"
          />
          {searchQuery && (
            <button
              onClick={() => {
                setSearchQuery('');
                sound.playCardFlip();
              }}
              title="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-white rounded-md transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Search Feedback and Quick Preset Filters */}
        <div className="flex items-center gap-2 text-xs text-slate-400 shrink-0">
          {searchQuery ? (
            <div className="flex items-center gap-2">
              <span className="font-mono text-amber-300 font-semibold bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/30">
                {filteredVault.length} {filteredVault.length === 1 ? 'card' : 'cards'} found
              </span>
              <button
                onClick={() => {
                  setSearchQuery('');
                  sound.playCardFlip();
                }}
                className="text-[11px] text-slate-400 hover:text-white underline"
              >
                Clear
              </button>
            </div>
          ) : (
            <div className="hidden md:flex items-center gap-1.5 text-[11px] text-slate-500">
              <span>Quick tags:</span>
              {['Charizard', '151', 'Pikachu', 'Crown Zenith', 'Gold'].map((tag) => (
                <button
                  key={tag}
                  onClick={() => {
                    setSearchQuery(tag);
                    sound.playCardFlip();
                  }}
                  className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 hover:border-slate-700 text-slate-400 hover:text-white transition-colors"
                >
                  {tag}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Controls & Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-3.5 obsidian-panel rounded-2xl text-xs">
        {/* Filters */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-slate-400 font-medium mr-1 flex items-center gap-1">
            <Filter className="w-3.5 h-3.5" />
            Filter:
          </span>
          {[
            { id: 'all', label: 'All Cards' },
            { id: 'grails', label: '👑 Grails & SIR' },
            { id: 'ultras', label: '⚡ Ultra Rares' },
            { id: 'holos', label: '✨ Holos' },
            { id: 'uncommon', label: '🔷 Uncommon' },
            { id: 'common', label: '⚪ Common' },
            { id: 'favorites', label: '⭐ Favorites' },
          ].map((f) => (
            <button
              key={f.id}
              onClick={() => {
                setFilterRarity(f.id);
                sound.playCardFlip();
              }}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                filterRarity === f.id
                  ? 'bg-amber-500 text-slate-950 font-bold shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Sort & Batch Sell */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-400 font-medium">Sort:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-slate-950 border border-slate-700 text-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:outline-none focus:border-amber-500"
            >
              <option value="market">Highest TCG Price</option>
              <option value="coins">Highest Coin Buyback</option>
              <option value="newest">Recently Pulled</option>
              <option value="name">Alphabetical</option>
            </select>
          </div>

          {nonHoloItems.length > 0 && (
            <button
              onClick={handleSellNonHolos}
              title="Quick-sell all commons and uncommons"
              className="flex items-center gap-1.5 text-xs font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 px-3 py-1.5 rounded-lg transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Sell Non-Holos (+{nonHoloCoins.toLocaleString()} 🪙)</span>
            </button>
          )}
        </div>
      </div>

      {/* Grid of Vault Cards with Color-Coded Borders & Rarity Badges */}
      {sortedVault.length > 0 ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4">
          {sortedVault.map((item) => {
            const config = getRarityConfig(item.card.rarity);
            const RarityIcon = config.badgeIcon;
            const isSecret = config.tier === 'grail';
            const isHolo = config.tier === 'holo';

            return (
              <div
                key={item.instanceId}
                className={`group relative rounded-2xl pack-card-obsidian border-2 ${config.borderColor} ${config.glowShadow} p-2.5 flex flex-col justify-between space-y-2.5 transition-all duration-200 hover:-translate-y-1.5`}
              >
                {/* Card Image Display with Color-Coded Inner Border */}
                <div
                  onClick={() => onInspectCard(item.card)}
                  className={`relative w-full aspect-[2.5/3.5] rounded-lg overflow-hidden bg-slate-950 border ${config.imageBorderColor} cursor-pointer`}
                >
                  {isSecret && (
                    <div className="absolute inset-0 secret-rare-gradient pointer-events-none z-10" />
                  )}
                  {isHolo && !isSecret && (
                    <div className="absolute inset-0 holo-gradient pointer-events-none z-10" />
                  )}

                  <img
                    src={item.card.images.small}
                    alt={item.card.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                    referrerPolicy="no-referrer"
                  />

                  {/* Top-Right Color-Coded Rarity Badge with Icon */}
                  <div className="absolute top-1.5 right-1.5 z-20">
                    <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider ${config.badgeBg}`}>
                      <RarityIcon className="w-2.5 h-2.5 shrink-0" />
                      <span>{config.shortTag}</span>
                    </div>
                  </div>

                  {/* Favorite Toggle Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleFavorite(item.instanceId);
                      sound.playCardFlip();
                    }}
                    className="absolute top-1.5 left-1.5 z-20 p-1 rounded-full bg-black/60 hover:bg-black/90 transition-colors"
                  >
                    <Star
                      className={`w-3.5 h-3.5 ${
                        item.isFavorite ? 'fill-amber-400 text-amber-400' : 'text-slate-400'
                      }`}
                    />
                  </button>

                  {/* 3D Inspect Eye Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onInspectCard(item.card);
                    }}
                    title="Inspect 3D Card"
                    className="absolute bottom-1.5 right-1.5 z-20 p-1 rounded-full bg-black/70 hover:bg-black/90 text-slate-300 hover:text-white transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Card Metadata with Color-Coded Rarity Indicator */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="truncate max-w-[80px] text-slate-400">{item.card.setName}</span>
                    {/* Visual Rarity Label with Icon */}
                    <span className={`flex items-center gap-0.5 text-[10px] ${config.tagColor}`}>
                      <RarityIcon className="w-2.5 h-2.5" />
                      <span>{config.label}</span>
                    </span>
                  </div>

                  <h3
                    onClick={() => onInspectCard(item.card)}
                    className="text-xs font-bold text-white truncate cursor-pointer hover:text-amber-300 transition-colors"
                  >
                    {item.card.name}
                  </h3>

                  <div className="flex items-center justify-between text-[11px] font-mono pt-0.5">
                    <span className="text-[#14F195] font-bold">
                      $
                      {(item.card.tcgplayer?.marketPrice || 1).toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </span>
                    <span className="text-amber-400 font-bold">
                      +{item.card.coinSellValue.toLocaleString()} 🪙
                    </span>
                  </div>
                </div>

                {/* Quick-Sell Single Card for Coins */}
                <button
                  onClick={() => onSellCard(item.instanceId, item.card)}
                  className="w-full flex items-center justify-center gap-1 py-1.5 rounded-xl text-[11px] font-bold bg-white/[0.06] hover:bg-[#CCFF00] hover:text-black text-[#CCFF00] border border-[#CCFF00]/30 hover:border-[#CCFF00] transition-all active:scale-95 cursor-pointer"
                >
                  <Coins className="w-3 h-3 shrink-0" />
                  <span className="truncate">Sell +{item.card.coinSellValue.toLocaleString()}</span>
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 border border-dashed border-slate-800 rounded-2xl p-8 space-y-4">
          <BookOpen className="w-12 h-12 text-slate-600 mx-auto" />
          {searchQuery ? (
            <>
              <h3 className="text-base font-bold text-slate-300">
                No cards match "{searchQuery}"
              </h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No cards in your collection matched this search term. Try a different Pokémon name, set name, or card number.
              </p>
              <button
                onClick={() => {
                  setSearchQuery('');
                  sound.playCardFlip();
                }}
                className="inline-flex items-center gap-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs transition-colors"
              >
                <span>Clear Search</span>
              </button>
            </>
          ) : (
            <>
              <h3 className="text-base font-bold text-slate-300">No Cards Found in This Filter</h3>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Try switching your rarity filter above or rip more booster packs to expand your collection!
              </p>
              <button
                onClick={() => setFilterRarity('all')}
                className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-700 text-white font-bold px-4 py-2 rounded-xl text-xs transition-colors"
              >
                <span>Show All Cards</span>
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
};
