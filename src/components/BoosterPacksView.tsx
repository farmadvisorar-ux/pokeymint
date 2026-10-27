import React, { useState } from 'react';
import { BoosterPack, LiveDrop } from '../types/pokemon';
import { BOOSTER_PACKS, INITIAL_LIVE_DROPS } from '../services/pokemonTcgApi';
import { getAdminSettings } from '../services/adminService';
import { Sparkles, Zap, Flame, ShieldAlert, ArrowRight, Trophy } from 'lucide-react';
import { sound } from '../utils/audio';

interface BoosterPacksViewProps {
  onSelectPack: (pack: BoosterPack, count: number) => void;
  coins: number;
  onOpenCoinStore: () => void;
  onInspectCard: (cardId: string) => void;
}

export const BoosterPacksView: React.FC<BoosterPacksViewProps> = ({
  onSelectPack,
  coins,
  onOpenCoinStore,
}) => {
  const settings = getAdminSettings();
  const [selectedSeries, setSelectedSeries] = useState<string>('all');
  const [liveDrops] = useState<LiveDrop[]>(INITIAL_LIVE_DROPS);

  const filteredPacks = (selectedSeries === 'all'
    ? BOOSTER_PACKS
    : BOOSTER_PACKS.filter((p) => p.series.toLowerCase().includes(selectedSeries.toLowerCase()))
  ).map((p) => ({
    ...p,
    costCoins: Math.max(p.costCoins, settings.minPackCostCoins),
  }));

  const handleRipClick = (pack: BoosterPack, count: number) => {
    const effectiveCost = Math.max(pack.costCoins, settings.minPackCostCoins);
    const totalCost = effectiveCost * count;
    if (coins < totalCost) {
      sound.playCardFlip();
      onOpenCoinStore();
      return;
    }
    sound.playCardSlide();
    onSelectPack({ ...pack, costCoins: effectiveCost }, count);
  };

  return (
    <div className="space-y-8 pb-16">
      {/* Live Drops Ticker Banner */}
      <div className="bg-slate-900/60 border-y border-slate-800/80 overflow-hidden py-2 px-4 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-400 whitespace-nowrap shrink-0">
            <Trophy className="w-3.5 h-3.5" />
            <span>RECENT GRAILS:</span>
          </div>

          <div className="flex items-center gap-6 overflow-x-auto no-scrollbar scroll-smooth text-xs text-slate-300 py-0.5">
            {liveDrops.map((drop) => (
              <div key={drop.id} className="flex items-center gap-2 whitespace-nowrap shrink-0">
                <span className="font-semibold text-slate-400">{drop.trainer}</span>
                <span className="text-slate-500">pulled</span>
                <span className="font-bold text-white bg-slate-800/80 px-2 py-0.5 rounded border border-slate-700">
                  {drop.cardName}
                </span>
                <span className="text-amber-400 font-mono font-bold">
                  +{drop.coinValue.toLocaleString()} Coins
                </span>
                <span className="text-slate-600 text-[10px]">({drop.timeAgo})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-8 space-y-8">
        {/* Hero Section */}
        <div className="relative rounded-2xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 p-6 md:p-8 overflow-hidden shadow-2xl">
          {/* Subtle ambient background glow */}
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400 tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>DIGITAL PACK RIPS · TCG FUNDS LEADERBOARD · 1,000 COINS / $1</span>
            </div>

            <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white font-display text-balance">
              Rip Rare Pokémon Packs. <br />
              <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 bg-clip-text text-transparent">
                Climb the #1 TCG Funds Leaderboard.
              </span>
            </h1>

            <p className="text-sm md:text-base text-slate-400 leading-relaxed">
              Virtual packs with authentic Pokémon TCG data and extensive commons. Build your TCG portfolio funds to dominate the global leaderboard. Packs start at <strong className="text-white">$15.00 (15,000 Coins)</strong>. Minimum deposit is <strong className="text-white">$25.00 (25,000 Coins)</strong>.
            </p>

            {/* Legal compliance notice bar */}
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400">
              <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong>100% Digital & Fair:</strong> All cards are digital collectibles. Sell-backs return PokéCoins to keep playing and climbing the leaderboard. No physical cards are shipped.
              </span>
            </div>
          </div>
        </div>

        {/* Series Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="flex items-center gap-1.5 p-1 bg-slate-900 rounded-xl border border-slate-800">
            {[
              { id: 'all', label: 'All Packs' },
              { id: 'scarlet', label: 'Scarlet & Violet' },
              { id: 'sword', label: 'Sword & Shield' },
              { id: 'vintage', label: 'Vintage 1999' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setSelectedSeries(tab.id);
                  sound.playCardFlip();
                }}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  selectedSeries === tab.id
                    ? 'bg-amber-500 text-slate-950 shadow-md'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-400 font-medium">
            Showing <span className="text-white font-bold">{filteredPacks.length}</span> Booster Packs
          </div>
        </div>

        {/* Packs Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredPacks.map((pack) => {
            const coverCard = pack.cardPool[0];
            const canAfford = coins >= pack.costCoins;

            return (
              <div
                key={pack.id}
                className="group relative rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-slate-700/80 transition-all duration-300 flex flex-col overflow-hidden shadow-xl hover:shadow-2xl hover:shadow-amber-950/20"
              >
                {/* Pack Visual Wrapper Preview Header */}
                <div className="relative h-64 bg-slate-950 overflow-hidden flex items-center justify-center p-4">
                  {/* Foil Ambient Background */}
                  <div
                    className={`absolute inset-0 bg-gradient-to-t ${pack.accentGradient} opacity-20 group-hover:opacity-30 transition-opacity duration-300`}
                  />

                  {/* Top and Bottom Crimped Foil Edge Visuals */}
                  <div className="absolute top-0 inset-x-0 h-3 crimped-edge opacity-60 z-20" />
                  <div className="absolute bottom-0 inset-x-0 h-3 crimped-edge opacity-60 z-20" />

                  {/* Badge */}
                  <div className="absolute top-4 left-4 z-20">
                    <span className="text-[11px] font-bold tracking-wide uppercase px-2.5 py-1 rounded bg-black/70 backdrop-blur-md text-amber-300 border border-amber-500/30">
                      {pack.badge}
                    </span>
                  </div>

                  {/* Set Tag */}
                  <div className="absolute top-4 right-4 z-20">
                    <span className="text-[11px] font-mono text-slate-300 bg-black/60 backdrop-blur-md px-2 py-0.5 rounded border border-slate-800">
                      {pack.setNumber} · {pack.year}
                    </span>
                  </div>

                  {/* 3D Booster Pack Art Simulation */}
                  <div className="relative z-10 w-44 h-56 rounded-xl shadow-2xl p-2.5 flex flex-col justify-between border border-white/20 overflow-hidden group-hover:scale-105 transition-transform duration-300">
                    {/* Metallic foil shine gradient */}
                    <div className="absolute inset-0 foil-texture pointer-events-none z-10 opacity-70" />

                    {/* Pack Background Gradient */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${pack.accentGradient} opacity-90`} />

                    {/* Pack Top Label */}
                    <div className="relative z-20 text-center pt-1">
                      <span className="text-[10px] font-black uppercase tracking-widest text-white/90 drop-shadow">
                        POKÉMON TCG
                      </span>
                      <h4 className="text-xs font-black text-amber-200 drop-shadow uppercase truncate">
                        {pack.series}
                      </h4>
                    </div>

                    {/* Featured Center Card Art */}
                    <div className="relative z-20 mx-auto my-auto w-28 h-36 rounded-lg overflow-hidden border border-white/30 shadow-lg bg-black/40">
                      <img
                        src={coverCard?.images.small}
                        alt={pack.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    </div>

                    {/* Pack Bottom Seal */}
                    <div className="relative z-20 text-center pb-1">
                      <span className="text-[11px] font-bold text-white tracking-tight drop-shadow">
                        5 ADDITIONAL GAME CARDS
                      </span>
                    </div>
                  </div>
                </div>

                {/* Pack Information Body */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-bold text-white group-hover:text-amber-300 transition-colors">
                        {pack.name}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 line-clamp-2">
                      {pack.description}
                    </p>
                  </div>

                  {/* Top Grails Inside */}
                  <div className="space-y-1.5 p-3 rounded-xl bg-slate-950/60 border border-slate-800/80">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-400">
                      <span className="flex items-center gap-1">
                        <Flame className="w-3 h-3 text-rose-400" />
                        Top Grails Inside
                      </span>
                      <span className="text-slate-500">Max Value</span>
                    </div>

                    <div className="space-y-1 text-xs">
                      {pack.topGrailCards.slice(0, 2).map((grail, idx) => (
                        <div key={idx} className="flex items-center justify-between text-slate-300">
                          <span className="truncate pr-2 font-medium">{grail.name}</span>
                          <span className="font-mono text-amber-400 font-bold shrink-0">
                            +{grail.coinValue.toLocaleString()} 🪙
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2 pt-1">
                    <div className="flex items-center justify-between text-xs font-semibold px-1">
                      <span className="text-slate-400">Pack Price (${(pack.costCoins / 1000).toFixed(0)})</span>
                      <div className="flex items-center gap-1 text-amber-300 font-mono font-bold text-base">
                        <span>{pack.costCoins.toLocaleString()}</span>
                        <span className="text-xs text-amber-400">Coins</span>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => handleRipClick(pack, 1)}
                        className={`col-span-2 flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl font-bold text-xs transition-all duration-150 active:scale-95 shadow-lg ${
                          canAfford
                            ? 'bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-amber-950/40'
                            : 'bg-slate-800 hover:bg-slate-700 text-amber-300'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5 fill-current" />
                        <span>{canAfford ? 'Rip 1x Pack' : 'Deposit Coins'}</span>
                      </button>

                      <button
                        onClick={() => handleRipClick(pack, 3)}
                        title="Rip 3 packs simultaneously"
                        className="flex items-center justify-center gap-1 py-2.5 px-2 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
                      >
                        <span>3x</span>
                        <ArrowRight className="w-3 h-3 text-slate-400" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
