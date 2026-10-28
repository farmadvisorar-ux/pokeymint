import React, { useState } from 'react';
import { BoosterPack, LiveDrop } from '../types/pokemon';
import { BOOSTER_PACKS, INITIAL_LIVE_DROPS } from '../services/pokemonTcgApi';
import { getAdminSettings } from '../services/adminService';
import { Sparkles, Zap, Flame, ShieldAlert, ArrowRight, Trophy, Star, Layers } from 'lucide-react';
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
  onInspectCard,
}) => {
  const settings = getAdminSettings();
  const [selectedSeries, setSelectedSeries] = useState<string>('all');
  const [liveDrops] = useState<LiveDrop[]>(INITIAL_LIVE_DROPS);

  const filteredPacks = (selectedSeries === 'all'
    ? BOOSTER_PACKS
    : BOOSTER_PACKS.filter((p) => {
        if (selectedSeries === 'scarlet') return p.series.toLowerCase().includes('scarlet');
        if (selectedSeries === 'sword') return p.series.toLowerCase().includes('sword');
        if (selectedSeries === 'sun') return p.series.toLowerCase().includes('sun');
        if (selectedSeries === 'vintage') return p.series.toLowerCase().includes('vintage');
        return true;
      })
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
            <span>RECENT GRAIL PULLS:</span>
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
        <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900/90 to-slate-950 border border-slate-800 p-6 md:p-10 overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-rose-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-3xl space-y-4">
            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-amber-400 tracking-wider">
              <span className="px-2.5 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>10 AUTHENTIC BOOSTER PACKS</span>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-center gap-1.5 font-mono">
                <span>100% CRYPTO DEPOSITS (7 CHAINS)</span>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 flex items-center gap-1.5 font-mono">
                <span>TOP PULL: $350.00 GRAIL</span>
              </span>
            </div>

            <h1 className="text-3xl md:text-5xl font-black tracking-tight text-white font-display text-balance">
              Rip Heavy Foil Booster Packs. <br />
              <span className="bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 bg-clip-text text-transparent">
                Hunt $350 Grails & Top the Leaderboard.
              </span>
            </h1>

            <p className="text-sm md:text-base text-slate-400 leading-relaxed">
              Virtual packs engineered with authentic 3D foil wrappers, true holographic diffraction, official Pokémon TCG card data, and thrilling high-stakes pull odds. Packs start at <strong className="text-white">$15.00 (15,000 Coins)</strong> with direct on-chain crypto funding.
            </p>

            {/* Legal & Fair Notice Bar */}
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-400">
              <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong className="text-slate-200">100% Digital & Fair:</strong> All cards are authentic digital collectibles. Instant sell-backs return liquid PokéCoins to keep ripping or climb the global leaderboard.
              </span>
            </div>
          </div>
        </div>

        {/* Series Filter Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-slate-900 rounded-2xl border border-slate-800">
            {[
              { id: 'all', label: 'All Packs (10)' },
              { id: 'scarlet', label: 'Scarlet & Violet' },
              { id: 'sword', label: 'Sword & Shield' },
              { id: 'sun', label: 'Sun & Moon' },
              { id: 'vintage', label: 'Vintage Classics' },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  setSelectedSeries(tab.id);
                  sound.playCardFlip();
                }}
                className={`px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap ${
                  selectedSeries === tab.id
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-xs text-slate-400 font-medium">
            Showing <span className="text-white font-bold">{filteredPacks.length}</span> Premium Booster Packs
          </div>
        </div>

        {/* 10 Packs Grid with AAA 3D Foil Presentation */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredPacks.map((pack) => {
            const coverCard = pack.cardPool.find((c) => c.id === pack.packCoverCardId) || pack.cardPool[0];
            const canAfford = coins >= pack.costCoins;
            const topHit = pack.topGrailCards[0];

            return (
              <div
                key={pack.id}
                className="group relative rounded-3xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 transition-all duration-300 flex flex-col overflow-hidden shadow-2xl hover:shadow-amber-950/30"
              >
                {/* 3D Realistic Foil Pack Wrapper Presentation */}
                <div className="relative h-84 bg-slate-950/90 overflow-hidden flex items-center justify-center p-6 border-b border-slate-800/60">
                  {/* Subtle Background Glow */}
                  <div
                    className={`absolute inset-0 bg-gradient-to-t ${pack.accentGradient} opacity-20 group-hover:opacity-35 transition-opacity duration-300`}
                  />

                  {/* Top Badge */}
                  <div className="absolute top-4 left-4 z-30">
                    <span className="text-[11px] font-black tracking-wider uppercase px-3 py-1 rounded-full bg-black/80 backdrop-blur-md text-amber-300 border border-amber-500/40 shadow-lg flex items-center gap-1.5">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      {pack.badge}
                    </span>
                  </div>

                  {/* Set Code & Year Tag */}
                  <div className="absolute top-4 right-4 z-30">
                    <span className="text-[11px] font-mono font-bold text-slate-300 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-slate-700 shadow-lg">
                      {pack.setNumber} · {pack.year}
                    </span>
                  </div>

                  {/* PHYSICAL 3D BOOSTER PACK WRAPPER */}
                  <div className="foil-pack-3d relative z-20 w-48 h-68 rounded-2xl overflow-hidden flex flex-col justify-between border border-white/20 select-none">
                    {/* Dynamic Iridescent Rainbow Diffraction Layer on Hover */}
                    <div className="rainbow-diffraction absolute inset-0 pointer-events-none z-20" />

                    {/* Specular Foil Lighting */}
                    <div className="foil-texture absolute inset-0 pointer-events-none z-10 opacity-70" />

                    {/* Pack Background Color Gradient */}
                    <div className={`absolute inset-0 bg-gradient-to-br ${pack.accentGradient} opacity-95`} />

                    {/* TOP SERRATED CRIMPED METAL SEAL */}
                    <div className="foil-crimp-header relative z-30 h-4 w-full flex items-center justify-center border-b border-black/40">
                      <div className="w-12 h-1 rounded-full bg-white/40" />
                    </div>

                    {/* TEAR NOTCH INDICATORS ("◀ TEAR HERE ▶") */}
                    <div className="relative z-30 px-2 py-0.5 flex items-center justify-between text-[8px] font-black tracking-widest text-white/80 border-b border-dashed border-white/30 uppercase bg-black/25">
                      <span>◀ TEAR</span>
                      <span className="text-[7px] text-amber-300">AUTHENTIC FOIL SEAL</span>
                      <span>TEAR ▶</span>
                    </div>

                    {/* EMBOSSED FOIL PACK LOGO & SERIES TITLE */}
                    <div className="relative z-20 text-center px-2 pt-1">
                      <span className="text-[9px] font-black uppercase tracking-widest text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.8)]">
                        POKÉMON TCG
                      </span>
                      <h4 className="text-xs font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] uppercase truncate tracking-tight">
                        {pack.name}
                      </h4>
                    </div>

                    {/* CENTER EMBOSSED CARD ART WINDOW */}
                    <div className="relative z-20 mx-auto my-auto w-30 h-40 rounded-xl overflow-hidden border-2 border-amber-300/60 shadow-2xl bg-black/50 group-hover:scale-105 transition-transform duration-300">
                      <img
                        src={coverCard?.images.small}
                        alt={pack.name}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent flex items-end p-1.5">
                        <span className="text-[9px] font-bold text-amber-300 truncate w-full drop-shadow">
                          {pack.featuredPokemon}
                        </span>
                      </div>
                    </div>

                    {/* BOTTOM OFFICIAL GUARANTEE RIBBON */}
                    <div className="relative z-20 text-center py-0.5 bg-black/30 backdrop-blur-xs">
                      <span className="text-[9px] font-extrabold text-white tracking-wider drop-shadow uppercase">
                        5 ADDITIONAL GAME CARDS
                      </span>
                    </div>

                    {/* BOTTOM SERRATED CRIMPED METAL SEAL */}
                    <div className="foil-crimp-footer relative z-30 h-4 w-full flex items-center justify-center border-t border-black/40">
                      <div className="w-12 h-1 rounded-full bg-white/40" />
                    </div>
                  </div>
                </div>

                {/* Pack Information Body */}
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-lg font-black text-white group-hover:text-amber-300 transition-colors font-display">
                        {pack.name}
                      </h3>
                    </div>
                    <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                      {pack.description}
                    </p>
                  </div>

                  {/* Top Grails Inside Drawer */}
                  <div className="space-y-2 p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800">
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                      <span className="flex items-center gap-1.5 text-amber-400">
                        <Flame className="w-3.5 h-3.5 text-rose-400" />
                        Top Grails Inside
                      </span>
                      <span className="text-emerald-400 font-mono font-bold">
                        Up to ${(topHit?.marketValueUsd || 350).toFixed(2)}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs">
                      {pack.topGrailCards.slice(0, 3).map((grail, idx) => (
                        <div
                          key={idx}
                          className="flex items-center justify-between text-slate-300 hover:text-white transition-colors"
                        >
                          <span className="truncate pr-2 font-medium text-[11px]">
                            {grail.name}
                          </span>
                          <div className="flex items-center gap-1.5 shrink-0 font-mono">
                            <span className="text-emerald-400 text-[10px] font-semibold">
                              ${grail.marketValueUsd.toFixed(2)}
                            </span>
                            <span className="text-amber-400 font-bold text-[11px]">
                              +{grail.coinValue.toLocaleString()} 🪙
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Buttons: 1x, 3x, 5x */}
                  <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
                    <div className="flex items-center justify-between text-xs font-semibold px-1">
                      <span className="text-slate-400 font-medium">Pack Price</span>
                      <div className="flex items-center gap-1.5 text-amber-300 font-mono font-bold text-base">
                        <span>{pack.costCoins.toLocaleString()}</span>
                        <span className="text-xs text-slate-400 font-sans">
                          (${ (pack.costCoins / 1000).toFixed(2) })
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-2">
                      {/* Primary 1x Rip Button */}
                      <button
                        onClick={() => handleRipClick(pack, 1)}
                        className={`col-span-2 flex items-center justify-center gap-2 py-3 px-3 rounded-xl font-black text-xs uppercase tracking-wider transition-all duration-150 active:scale-95 shadow-lg ${
                          canAfford
                            ? 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 shadow-amber-500/20'
                            : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30'
                        }`}
                      >
                        <Zap className="w-3.5 h-3.5 fill-current" />
                        <span>{canAfford ? 'Rip 1x' : 'Get Coins'}</span>
                      </button>

                      {/* 3x Bundle Rip Button */}
                      <button
                        onClick={() => handleRipClick(pack, 3)}
                        title={`Rip 3 packs (${(pack.costCoins * 3).toLocaleString()} Coins)`}
                        className={`flex items-center justify-center gap-1 py-3 px-2 rounded-xl font-bold text-xs transition-all active:scale-95 border ${
                          coins >= pack.costCoins * 3
                            ? 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-amber-500/30'
                            : 'bg-slate-900 hover:bg-slate-800 text-slate-400 border-slate-800'
                        }`}
                      >
                        <span>3x</span>
                        <Layers className="w-3 h-3" />
                      </button>

                      {/* 5x Mega Rip Button */}
                      <button
                        onClick={() => handleRipClick(pack, 5)}
                        title={`Rip 5 packs (${(pack.costCoins * 5).toLocaleString()} Coins)`}
                        className={`flex items-center justify-center gap-1 py-3 px-2 rounded-xl font-bold text-xs transition-all active:scale-95 border ${
                          coins >= pack.costCoins * 5
                            ? 'bg-indigo-900/40 hover:bg-indigo-800/50 text-indigo-300 border-indigo-500/40 shadow-sm'
                            : 'bg-slate-900 hover:bg-slate-800 text-slate-500 border-slate-800'
                        }`}
                      >
                        <span>5x</span>
                        <ArrowRight className="w-3 h-3" />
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
