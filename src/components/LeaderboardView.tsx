import React, { useState, useMemo, useEffect } from 'react';
import { LeaderboardTrainer, PokemonCard, UserProfile, VaultCard } from '../types/pokemon';
import {
  getLeaderboard,
  getUserRankStats,
  fetchCloudLeaderboardTrainers,
} from '../services/leaderboardService';
import { POKEMON_CARD_BACK } from '../services/pokemonTcgApi';
import { Trophy, Crown, Flame, Search, Zap, Eye } from 'lucide-react';
import { sound } from '../utils/audio';

interface LeaderboardViewProps {
  currentUser: UserProfile | null;
  vault: VaultCard[];
  packsOpened: number;
  liquidTcgFunds?: number;
  onOpenPacks: () => void;
  onOpenCoinStore: () => void;
  onInspectCard?: (card: PokemonCard) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  currentUser,
  vault,
  packsOpened,
  liquidTcgFunds = 0,
  onOpenPacks,
  onInspectCard,
}) => {
  const [filterTab, setFilterTab] = useState<'all' | 'top_sirs' | 'elite'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [displayCount, setDisplayCount] = useState(30);
  const [cloudTrainers, setCloudTrainers] = useState<LeaderboardTrainer[]>([]);

  useEffect(() => {
    let active = true;
    fetchCloudLeaderboardTrainers().then((list) => {
      if (active && list.length > 0) {
        setCloudTrainers(list);
      }
    });
    return () => {
      active = false;
    };
  }, [currentUser?.id]);

  const rawLeaderboard = useMemo(
    () => getLeaderboard(currentUser, vault, packsOpened, liquidTcgFunds, cloudTrainers),
    [currentUser, vault, packsOpened, liquidTcgFunds, cloudTrainers]
  );

  const userRankStats = useMemo(
    () => getUserRankStats(currentUser, vault, packsOpened, liquidTcgFunds, cloudTrainers),
    [currentUser, vault, packsOpened, liquidTcgFunds, cloudTrainers]
  );

  const handleInspectGrail = (trainer: LeaderboardTrainer) => {
    if (!onInspectCard || !trainer.bestCardImage || trainer.bestCardImage === POKEMON_CARD_BACK) {
      return;
    }
    const price = Math.max(1, Number(trainer.biggestHitUsd) || 100);
    const smallImg = trainer.bestCardImage;
    const largeImg =
      smallImg.includes('images.pokemontcg.io/') && smallImg.endsWith('.png') && !smallImg.endsWith('_hires.png')
        ? smallImg.replace(/\.png$/, '_hires.png')
        : smallImg;
    const setMatch = smallImg.match(/images\.pokemontcg\.io\/([^/]+)\/([^/.]+)/);
    onInspectCard({
      id: `hof-${trainer.id}`,
      name: trainer.bestCardName,
      supertype: 'Pokémon',
      subtypes: ['Hall of Fame Grail'],
      number: setMatch ? setMatch[2].toUpperCase() : '001',
      rarity: price >= 1000 ? 'Secret Rare' : 'Special Illustration Rare',
      images: { small: smallImg, large: largeImg },
      tcgplayer: { marketPrice: price },
      coinSellValue: Math.round(price * 1000),
      setId: setMatch ? setMatch[1] : 'sovereign',
      setName: `${trainer.username}'s Prized Vault Grail`,
    });
  };

  // Filter & Search Logic
  const filteredBoard = useMemo(() => {
    let list = [...rawLeaderboard];

    if (filterTab === 'top_sirs') {
      list.sort((a, b) => b.sirCount - a.sirCount || b.tcgFundsUsd - a.tcgFundsUsd);
    } else if (filterTab === 'elite') {
      list = list.slice(0, 25);
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (t) =>
          t.username.toLowerCase().includes(q) ||
          t.id.toLowerCase().includes(q) ||
          t.bestCardName.toLowerCase().includes(q)
      );
    }

    return list;
  }, [rawLeaderboard, filterTab, searchQuery]);

  const top1 = rawLeaderboard[0];
  const top2 = rawLeaderboard[1];
  const top3 = rawLeaderboard[2];

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-6 space-y-8 pb-28 select-none">
      {/* Enterprise Institutional Rankings Header */}
      <div className="enterprise-command-deck rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 relative overflow-hidden">
        <span className="pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t border-l border-amber-400/60" />
        <span className="pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t border-r border-amber-400/60" />
        <div className="space-y-1.5 relative z-10">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono font-black tracking-widest uppercase text-[#CCFF00]">
            <Trophy className="w-3.5 h-3.5 fill-current text-amber-300" />
            <span>SYS.REGISTRY // GLOBAL SOVEREIGN HALL OF FAME ({rawLeaderboard.length} INDEXED)</span>
          </div>
          <h1 className="text-3xl md:text-4xl font-black text-white uppercase tracking-tight font-display">
            Institutional Collector Rankings
          </h1>
          <p className="text-xs text-slate-300 max-w-2xl font-medium leading-relaxed">
            Real-time portfolio leaderboard ranked by verified <strong className="text-[#CCFF00]">Vault Valuation</strong>,{' '}
            <strong className="text-amber-300">Sovereign &amp; SIR Allocations</strong>, and lifetime pack volume.
          </p>
        </div>

        <div className="flex items-center gap-3 relative z-10 shrink-0">
          <button
            onClick={() => {
              sound.playCardSlide();
              onOpenPacks();
            }}
            className="sovereign-btn-gold flex items-center gap-2 uppercase px-6 py-3.5 rounded-xl text-xs cursor-pointer"
          >
            <Flame className="w-4 h-4 fill-current" />
            <span>Rip Packs to Climb #1</span>
          </button>
        </div>
      </div>

      {/* USER ACTIVE STANDING & HYPE CLIMB BAR */}
      <div className="p-5 md:p-6 rounded-3xl obsidian-panel border-[#CCFF00]/40 flex flex-col lg:flex-row lg:items-center justify-between gap-6 relative overflow-hidden">
        {/* Glow ambient light */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#CCFF00]/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-center gap-5 z-10">
          <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl bg-gradient-to-tr from-[#CCFF00] via-emerald-400 to-cyan-500 p-0.5 shadow-xl shrink-0">
            <div className="w-full h-full bg-[#08090D] rounded-[14px] flex flex-col items-center justify-center">
              <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">RANK</span>
              <span className="text-2xl md:text-3xl font-black text-[#CCFF00] font-mono leading-none mt-0.5">
                #{userRankStats.currentRank}
              </span>
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-base font-black text-white tracking-wide">
                {currentUser ? currentUser.username : 'Guest Challenger (Register to Save Rank)'}
              </span>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[#1A1D2B] text-[#CCFF00] border border-[#2B3148]">
                {currentUser ? currentUser.id : 'ACTIVE RUN'}
              </span>
              {userRankStats.isFirstPlace ? (
                <span className="flex items-center gap-1 text-[11px] font-black px-2.5 py-0.5 rounded bg-[#CCFF00] text-black shadow-lg shadow-[#CCFF00]/30 animate-pulse">
                  <Crown className="w-3.5 h-3.5 fill-current" />
                  REIGNING WORLD CHAMPION
                </span>
              ) : (
                <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Climbing Challenger
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs font-mono">
              <span className="text-slate-400">
                Your TCG Funds:{' '}
                <strong className="text-white font-bold text-sm">
                  $
                  {userRankStats.userTcgFunds.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}{' '}
                  USD
                </strong>
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400 flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                <span>SIR Hits:</span>
                <strong className="text-[#CCFF00] font-black text-sm">{userRankStats.userSirCount}</strong>
              </span>
              <span className="text-slate-600">|</span>
              <span className="text-slate-400">{vault.length} Cards in Vault</span>
            </div>
          </div>
        </div>

        {/* Motivational Gap Tracker & Overtake Button */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 z-10">
          {!userRankStats.isFirstPlace && userRankStats.nextCompetitor && (
            <div className="text-left lg:text-right">
              <span className="text-slate-400 block text-[11px] font-semibold">
                Gap to #{userRankStats.currentRank - 1} (@{userRankStats.nextCompetitor.username}):
              </span>
              <span className="font-mono text-[#CCFF00] font-black text-base">
                +$
                {userRankStats.gapUsd.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{' '}
                USD needed
              </span>
              <span className="block text-[10px] text-slate-500 font-mono mt-0.5">
                Gap to #1 Crown: $
                {userRankStats.gapToRank1Usd.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
            </div>
          )}

          <button
            onClick={() => {
              sound.playCardSlide();
              onOpenPacks();
            }}
            className="lastpack-btn-lime flex items-center gap-2 text-black font-black uppercase px-6 py-3 rounded-xl text-xs shadow-xl active:scale-95 cursor-pointer whitespace-nowrap"
          >
            <Zap className="w-4 h-4 fill-current" />
            <span>Rip to Surge to #1 ➔</span>
          </button>
        </div>
      </div>

      {/* PODIUM TOP 3 SHOWCASE */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-4 items-end">
        {/* Rank #2 Silver */}
        {top2 && (
          <div className="order-2 md:order-1 rounded-3xl obsidian-panel p-5 flex flex-col items-center text-center space-y-3 relative hover:border-sky-400/60 transition-all">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-slate-200 to-slate-500 p-0.5 shadow-lg">
              <div className="w-full h-full rounded-[10px] bg-[#08090D] flex items-center justify-center text-slate-200 font-black text-2xl font-mono">
                #2
              </div>
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-300 px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/15">
                {top2.badge}
              </span>
              <h3 className="text-lg font-black text-white mt-1.5 font-display">{top2.username}</h3>
              <span className="text-[10px] font-mono text-slate-500">{top2.id}</span>
            </div>

            {/* HUGE SIR COUNTER */}
            <div className="w-full py-2.5 px-3 rounded-xl bg-black/50 border border-white/10 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total SIR Hits</span>
              <div className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span className="text-xl font-black font-mono text-[#CCFF00]">{top2.sirCount}</span>
                <span className="text-[10px] text-slate-400 font-bold uppercase">HITS</span>
              </div>
            </div>

            <div className="w-full p-2.5 rounded-xl bg-black/60 border border-white/10 space-y-0.5">
              <span className="text-[10px] text-slate-400 block uppercase font-bold">TCG Funds &amp; Value</span>
              <span className="text-xl font-black font-mono text-white">
                ${top2.tcgFundsUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            <div
              onClick={() => handleInspectGrail(top2)}
              className="flex items-center gap-2.5 text-[11px] text-slate-300 w-full bg-black/50 hover:bg-black/70 p-2 rounded-xl border border-white/10 hover:border-sky-400/50 transition-colors cursor-pointer group"
              title="Click to inspect 3D Grail Card"
            >
              <img
                src={top2.bestCardImage}
                alt={top2.bestCardName}
                onError={(e) => {
                  e.currentTarget.src = POKEMON_CARD_BACK;
                }}
                className="w-8 h-11 object-cover rounded border border-white/20 shadow shrink-0 group-hover:scale-105 transition-transform"
              />
              <div className="text-left overflow-hidden flex-1">
                <span className="text-[9px] text-slate-400 font-bold block uppercase">Prized Grail</span>
                <span className="font-bold text-white truncate block max-w-[150px] group-hover:text-[#CCFF00] transition-colors">
                  {top2.bestCardName}
                </span>
                <span className="text-[10px] text-[#14F195] font-mono font-bold">
                  ${(top2.biggestHitUsd || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <Eye className="w-3.5 h-3.5 text-slate-500 group-hover:text-[#CCFF00] shrink-0" />
            </div>
          </div>
        )}

        {/* Rank #1 Gold World Champion */}
        {top1 && (
          <div className="order-1 md:order-2 rounded-3xl obsidian-podium-gold border-beam-gold p-6 flex flex-col items-center text-center space-y-3.5 relative -translate-y-3">
            <div className="absolute -top-4 px-4 py-1.5 rounded-full bg-gradient-to-r from-amber-400 via-yellow-300 to-[#CCFF00] text-black font-black text-xs flex items-center gap-1.5 shadow-xl shadow-amber-400/35 uppercase tracking-wider">
              <Crown className="w-4 h-4 fill-current" />
              <span>REIGNING WORLD CHAMPION #1</span>
            </div>

            <div className="w-18 h-18 rounded-2xl bg-gradient-to-tr from-[#CCFF00] via-yellow-300 to-amber-500 p-1 shadow-2xl mt-2">
              <div className="w-full h-full bg-[#08090D] rounded-[12px] flex items-center justify-center text-amber-300 font-black text-3xl font-mono">
                #1
              </div>
            </div>

            <div>
              <span className="text-[11px] font-black uppercase tracking-wider text-amber-300 px-3 py-1 rounded-full bg-amber-400/15 border border-amber-400/40">
                {top1.badge}
              </span>
              <h3 className="text-2xl font-black text-white mt-1.5 tracking-tight font-display">{top1.username}</h3>
              <span className="text-[11px] font-mono text-slate-400">{top1.id}</span>
            </div>

            {/* HUGE SIR COUNTER FOR #1 */}
            <div className="w-full py-3 px-4 rounded-xl bg-black/55 border border-amber-400/40 flex items-center justify-between shadow-lg">
              <span className="text-xs font-black uppercase tracking-wider text-slate-200">Total SIR Hits</span>
              <div className="flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-400 fill-amber-400 animate-bounce" />
                <span className="text-2xl md:text-3xl font-black font-mono text-[#CCFF00] drop-shadow-[0_0_10px_rgba(204,255,0,0.6)]">
                  {top1.sirCount}
                </span>
                <span className="text-xs text-[#CCFF00] font-black uppercase">SIRs</span>
              </div>
            </div>

            <div className="w-full p-3 rounded-xl bg-black/60 border border-white/10 space-y-0.5">
              <span className="text-[10px] text-slate-400 block font-bold uppercase">Total TCG Funds</span>
              <span className="text-2xl font-black font-mono text-[#CCFF00]">
                ${top1.tcgFundsUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
              </span>
            </div>

            <div
              onClick={() => handleInspectGrail(top1)}
              className="flex items-center gap-3 text-xs text-slate-300 w-full bg-black/55 hover:bg-black/75 p-3 rounded-xl border border-amber-400/35 hover:border-amber-300 transition-colors justify-center cursor-pointer group"
              title="Click to inspect 3D Sovereign Grail"
            >
              <img
                src={top1.bestCardImage}
                alt={top1.bestCardName}
                onError={(e) => {
                  e.currentTarget.src = POKEMON_CARD_BACK;
                }}
                className="w-10 h-14 object-cover rounded border-2 border-amber-300 shadow-lg shrink-0 group-hover:scale-105 transition-transform"
              />
              <div className="text-left overflow-hidden flex-1">
                <span className="text-[10px] text-amber-300 font-black uppercase block tracking-wider">
                  Crown Jewel Grail Hit
                </span>
                <span className="font-black text-white truncate block max-w-[165px] group-hover:text-amber-300 transition-colors">
                  {top1.bestCardName}
                </span>
                <span className="text-xs text-[#14F195] font-mono font-black">
                  ${(top1.biggestHitUsd || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
                </span>
              </div>
              <Eye className="w-4 h-4 text-amber-300/70 group-hover:text-amber-300 shrink-0" />
            </div>
          </div>
        )}

        {/* Rank #3 Bronze */}
        {top3 && (
          <div className="order-3 rounded-3xl obsidian-panel p-5 flex flex-col items-center text-center space-y-3 relative hover:border-amber-500/60 transition-all">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-800 p-0.5 shadow-lg">
              <div className="w-full h-full rounded-[10px] bg-[#08090D] flex items-center justify-center text-amber-400 font-black text-2xl font-mono">
                #3
              </div>
            </div>
            <div>
              <span className="text-[10px] font-black uppercase tracking-wider text-amber-300 px-2.5 py-0.5 rounded-full bg-amber-950/60 border border-amber-500/30">
                {top3.badge}
              </span>
              <h3 className="text-lg font-black text-white mt-1.5 font-display">{top3.username}</h3>
              <span className="text-[10px] font-mono text-slate-500">{top3.id}</span>
            </div>

            {/* HUGE SIR COUNTER */}
            <div className="w-full py-2.5 px-3 rounded-xl bg-black/50 border border-white/10 flex items-center justify-between">
              <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">Total SIR Hits</span>
              <div className="flex items-center gap-1.5">
                <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
                <span className="text-xl font-black font-mono text-[#CCFF00]">{top3.sirCount}</span>
                <span className="text-[10px] text-slate-400 font-bold uppercase">HITS</span>
              </div>
            </div>

            <div className="w-full p-2.5 rounded-xl bg-black/60 border border-white/10 space-y-0.5">
              <span className="text-[10px] text-slate-400 block uppercase font-bold">TCG Funds &amp; Value</span>
              <span className="text-xl font-black font-mono text-white">
                ${top3.tcgFundsUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>

            <div
              onClick={() => handleInspectGrail(top3)}
              className="flex items-center gap-2.5 text-[11px] text-slate-300 w-full bg-black/50 hover:bg-black/70 p-2 rounded-xl border border-white/10 hover:border-amber-500/50 transition-colors cursor-pointer group"
              title="Click to inspect 3D Grail Card"
            >
              <img
                src={top3.bestCardImage}
                alt={top3.bestCardName}
                onError={(e) => {
                  e.currentTarget.src = POKEMON_CARD_BACK;
                }}
                className="w-8 h-11 object-cover rounded border border-white/20 shadow shrink-0 group-hover:scale-105 transition-transform"
              />
              <div className="text-left overflow-hidden flex-1">
                <span className="text-[9px] text-slate-400 font-bold block uppercase">Prized Grail</span>
                <span className="font-bold text-white truncate block max-w-[150px] group-hover:text-amber-300 transition-colors">
                  {top3.bestCardName}
                </span>
                <span className="text-[10px] text-[#14F195] font-mono font-bold">
                  ${(top3.biggestHitUsd || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
              <Eye className="w-3.5 h-3.5 text-slate-500 group-hover:text-amber-300 shrink-0" />
            </div>
          </div>
        )}
      </div>

      {/* FILTER CONTROLS & SEARCH */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-4 border-t border-[#222636]">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilterTab('all')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${
              filterTab === 'all'
                ? 'lastpack-btn-lime text-black shadow-md'
                : 'bg-[#12141F] text-slate-300 hover:text-white border border-[#222636]'
            }`}
          >
            All {rawLeaderboard.length} Trainers
          </button>
          <button
            onClick={() => setFilterTab('top_sirs')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer flex items-center gap-1.5 ${
              filterTab === 'top_sirs'
                ? 'lastpack-btn-lime text-black shadow-md'
                : 'bg-[#12141F] text-slate-300 hover:text-white border border-[#222636]'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
            <span>Top SIR Pullers</span>
          </button>
          <button
            onClick={() => setFilterTab('elite')}
            className={`px-4 py-2 rounded-xl text-xs font-black uppercase tracking-wider transition-colors cursor-pointer ${
              filterTab === 'elite'
                ? 'lastpack-btn-lime text-black shadow-md'
                : 'bg-[#12141F] text-slate-300 hover:text-white border border-[#222636]'
            }`}
          >
            Top 25 Elite
          </button>
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search trainer, card..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-[#0D0E15] border border-[#222636] focus:border-[#CCFF00] rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none transition-colors"
          />
        </div>
      </div>

      {/* FULL LEADERBOARD TABLE - STRICT ALIGNED LAYERS */}
      <div className="space-y-3">
        <div className="obsidian-panel rounded-3xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[850px]">
              <thead className="bg-[#08090D] text-slate-400 text-[11px] font-black uppercase tracking-wider border-b border-[#222636]">
                <tr>
                  <th className="py-3.5 px-4 w-20 text-center">Rank</th>
                  <th className="py-3.5 px-4 min-w-[200px]">Trainer</th>
                  <th className="py-3.5 px-4 w-36 text-center text-amber-300">
                    <span className="flex items-center justify-center gap-1">
                      <Flame className="w-3.5 h-3.5 fill-current" />
                      <span>SIRs Pulled</span>
                    </span>
                  </th>
                  <th className="py-3.5 px-4 min-w-[220px]">Prized Pull</th>
                  <th className="py-3.5 px-4 w-28 text-center">Packs Ripped</th>
                  <th className="py-3.5 px-4 w-44 text-right text-[#CCFF00]">TCG Funds ($ USD)</th>
                  <th className="py-3.5 px-4 w-32 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1A1D2B]">
                {filteredBoard.slice(0, displayCount).map((trainer) => {
                  const isTop3 = trainer.rank <= 3;
                  return (
                    <tr
                      key={trainer.id}
                      className={`transition-colors ${
                        trainer.isCurrentUser
                          ? 'bg-[#1E2512] border-l-4 border-l-[#CCFF00] text-white font-bold'
                          : 'hover:bg-[#12141F] text-slate-300'
                      }`}
                    >
                      {/* 1. Rank */}
                      <td className="py-3.5 px-4 font-mono font-black text-center">
                        <div className="flex items-center justify-center">
                          {trainer.rank === 1 ? (
                            <span className="w-7 h-7 rounded-lg bg-[#CCFF00] text-black flex items-center justify-center text-xs font-black shadow-lg shadow-[#CCFF00]/40">
                              #1
                            </span>
                          ) : trainer.rank === 2 ? (
                            <span className="w-7 h-7 rounded-lg bg-slate-300 text-black flex items-center justify-center text-xs font-black shadow-md">
                              #2
                            </span>
                          ) : trainer.rank === 3 ? (
                            <span className="w-7 h-7 rounded-lg bg-amber-700 text-white flex items-center justify-center text-xs font-black shadow-md">
                              #3
                            </span>
                          ) : (
                            <span className="text-slate-400 font-bold text-sm">#{trainer.rank}</span>
                          )}
                        </div>
                      </td>

                      {/* 2. Trainer Info */}
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-xl bg-[#1A1D2B] border border-[#2B3148] flex items-center justify-center text-[#CCFF00] font-black text-sm shrink-0 shadow">
                            {trainer.username.substring(0, 1).toUpperCase()}
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-white text-xs truncate max-w-[150px]">
                                {trainer.username}
                              </span>
                              {trainer.isCurrentUser && (
                                <span className="px-1.5 py-0.5 rounded bg-[#CCFF00] text-black font-black text-[9px]">
                                  YOU
                                </span>
                              )}
                            </div>
                            <span className="text-[10px] text-slate-500 font-mono block">
                              {trainer.badge || 'Trainer'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 3. HUGE SIR NUMBER */}
                      <td className="py-3.5 px-4 text-center">
                        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#141724] border border-[#252A40]">
                          <Flame className="w-4 h-4 text-amber-400 fill-amber-400" />
                          <span className="font-mono text-base font-black text-[#CCFF00] drop-shadow-[0_0_6px_rgba(204,255,0,0.4)]">
                            {trainer.sirCount}
                          </span>
                          <span className="text-[9px] text-slate-400 font-bold uppercase">SIR</span>
                        </div>
                      </td>

                      {/* 4. Prized Pull */}
                      <td className="py-3.5 px-4">
                        <div
                          onClick={() => handleInspectGrail(trainer)}
                          className={`flex items-center gap-2.5 group ${
                            trainer.bestCardImage !== POKEMON_CARD_BACK ? 'cursor-pointer' : ''
                          }`}
                        >
                          <img
                            src={trainer.bestCardImage}
                            alt={trainer.bestCardName}
                            onError={(e) => {
                              e.currentTarget.src = POKEMON_CARD_BACK;
                            }}
                            className="w-6 h-9 object-cover rounded border border-slate-700 shadow shrink-0 group-hover:scale-110 transition-transform"
                          />
                          <div className="overflow-hidden">
                            <span className="text-xs font-semibold text-slate-200 group-hover:text-[#CCFF00] transition-colors truncate block max-w-[160px]">
                              {trainer.bestCardName}
                            </span>
                            <span className="text-[10px] font-mono text-[#14F195] font-bold">
                              {(trainer.biggestHitUsd || 0) > 0
                                ? `$${(trainer.biggestHitUsd || 0).toLocaleString('en-US', {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })} USD`
                                : 'Awaiting First Rip'}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* 5. Packs Ripped */}
                      <td className="py-3.5 px-4 text-center font-mono font-bold text-slate-300">
                        {trainer.packsRipped.toLocaleString()}
                      </td>

                      {/* 6. TCG Funds ($) */}
                      <td className="py-3.5 px-4 text-right">
                        <span className="font-mono text-sm font-black text-white">
                          ${trainer.tcgFundsUsd.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                        </span>
                      </td>

                      {/* 7. Action Button */}
                      <td className="py-3.5 px-4 text-center">
                        <button
                          onClick={() => {
                            sound.playCardSlide();
                            onOpenPacks();
                          }}
                          className="px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider bg-[#1A1D2B] hover:bg-[#CCFF00] hover:text-black text-slate-300 transition-colors cursor-pointer border border-[#2B3148]"
                        >
                          {trainer.isCurrentUser ? 'Rip More' : 'Overtake'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Show More Pagination */}
          {displayCount < filteredBoard.length && (
            <div className="p-4 bg-[#08090D] border-t border-[#222636] flex items-center justify-center gap-3">
              <button
                onClick={() => setDisplayCount((prev) => Math.min(prev + 30, filteredBoard.length))}
                className="lastpack-btn-lime text-black font-black uppercase text-xs px-6 py-2.5 rounded-xl cursor-pointer"
              >
                Load Next 30 Trainers ({filteredBoard.length - displayCount} remaining)
              </button>
              <button
                onClick={() => setDisplayCount(filteredBoard.length)}
                className="bg-[#12141F] hover:bg-[#1A1D2B] text-slate-300 font-black uppercase text-xs px-4 py-2.5 rounded-xl border border-[#222636] cursor-pointer"
              >
                Show All {filteredBoard.length}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
