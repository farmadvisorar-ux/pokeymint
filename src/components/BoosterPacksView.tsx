import React, { useState, useRef } from 'react';
import { BoosterPack, LiveDrop } from '../types/pokemon';
import { BOOSTER_PACKS, INITIAL_LIVE_DROPS } from '../services/pokemonTcgApi';
import { getAdminSettings } from '../services/adminService';
import {
  Sparkles,
  Zap,
  Flame,
  ShieldAlert,
  ArrowRight,
  Trophy,
  Crown,
  Layers,
  Gem,
  DollarSign,
  TrendingUp,
} from 'lucide-react';
import { sound } from '../utils/audio';

interface BoosterPacksViewProps {
  onSelectPack: (pack: BoosterPack, count: number) => void;
  coins: number;
  onOpenCoinStore: () => void;
  onInspectCard: (cardId: string) => void;
}

// 3D Interactive Tilting Booster Pack Card Component
const TiltPackCard: React.FC<{
  pack: BoosterPack;
  canAfford: boolean;
  coins: number;
  onRipClick: (pack: BoosterPack, count: number) => void;
}> = ({ pack, canAfford, coins, onRipClick }) => {
  const [tilt, setTilt] = useState<{ x: number; y: number; shineX: number; shineY: number }>({
    x: 0,
    y: 0,
    shineX: 50,
    shineY: 50,
  });
  const [isHovered, setIsHovered] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotateX = ((y - centerY) / centerY) * -12;
    const rotateY = ((x - centerX) / centerX) * 12;

    setTilt({
      x: rotateX,
      y: rotateY,
      shineX: (x / rect.width) * 100,
      shineY: (y / rect.height) * 100,
    });
  };

  const handleMouseEnter = () => {
    setIsHovered(true);
  };

  const handleMouseLeave = () => {
    setIsHovered(false);
    setTilt({ x: 0, y: 0, shineX: 50, shineY: 50 });
  };

  const coverCard = pack.cardPool.find((c) => c.id === pack.packCoverCardId) || pack.cardPool[0];
  const maxPayout = pack.maxPayoutUsd || pack.topGrailCards[0]?.marketValueUsd || 350;
  const isWhale = pack.tier === 'whale' || (pack.costCoins >= 500000);
  const isHighRoller = pack.tier === 'high_roller' || (pack.costCoins >= 100000 && !isWhale);

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`group relative rounded-3xl bg-slate-900/95 border transition-all duration-300 flex flex-col overflow-hidden shadow-2xl ${
        isWhale
          ? 'whale-gold-aura border-amber-500/70'
          : isHighRoller
          ? 'high-roller-aura border-purple-500/60'
          : 'border-slate-800 hover:border-amber-500/40 hover:shadow-amber-950/30'
      }`}
    >
      {/* Top Banner on High Payout Packs */}
      <div
        className={`py-2 px-4 text-center font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 ${
          isWhale
            ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-slate-950 shadow-md shadow-amber-500/30'
            : isHighRoller
            ? 'bg-gradient-to-r from-purple-600 via-fuchsia-500 to-indigo-600 text-white shadow-md'
            : 'bg-slate-950/80 border-b border-slate-800 text-amber-300'
        }`}
      >
        {isWhale ? (
          <>
            <Crown className="w-4 h-4 fill-current animate-bounce" />
            <span className="font-extrabold tracking-widest">
              PAYS OUT UP TO ${maxPayout.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
            </span>
            <Crown className="w-4 h-4 fill-current animate-bounce" />
          </>
        ) : isHighRoller ? (
          <>
            <Gem className="w-3.5 h-3.5 text-yellow-300 animate-pulse" />
            <span className="font-extrabold tracking-wider">
              PAYS OUT UP TO ${maxPayout.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD
            </span>
          </>
        ) : (
          <span className="text-[11px] font-bold text-slate-300 tracking-wide flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            <span>PAYS OUT UP TO ${maxPayout.toFixed(2)} USD ({(maxPayout * 1000).toLocaleString()} COINS)</span>
          </span>
        )}
      </div>

      {/* 3D Realistic Foil Pack Wrapper Stage */}
      <div className="relative h-92 bg-slate-950/90 overflow-hidden flex items-center justify-center p-6 border-b border-slate-800/60 perspective-1000">
        {/* Subtle Ambient Background Gradient */}
        <div
          className={`absolute inset-0 bg-gradient-to-t ${pack.accentGradient} opacity-20 group-hover:opacity-35 transition-opacity duration-300`}
        />

        {/* Top Badges */}
        <div className="absolute top-4 left-4 z-30">
          <span
            className={`text-[11px] font-black tracking-wider uppercase px-3 py-1 rounded-full backdrop-blur-md border shadow-lg flex items-center gap-1.5 ${
              isWhale
                ? 'bg-amber-950/80 text-amber-300 border-amber-400/60'
                : isHighRoller
                ? 'bg-purple-950/80 text-purple-300 border-purple-400/60'
                : 'bg-black/80 text-amber-300 border-amber-500/40'
            }`}
          >
            {isWhale && <Crown className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />}
            {isHighRoller && <Gem className="w-3.5 h-3.5 text-purple-400" />}
            {!isWhale && !isHighRoller && <Sparkles className="w-3 h-3 text-amber-400" />}
            <span>{pack.badge}</span>
          </span>
        </div>

        {/* Set Code Tag */}
        <div className="absolute top-4 right-4 z-30">
          <span className="text-[11px] font-mono font-bold text-slate-200 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-full border border-slate-700 shadow-lg">
            {pack.setNumber} · {pack.year}
          </span>
        </div>

        {/* PHYSICAL 3D BOOSTER PACK WRAPPER WITH INTERACTIVE TILT */}
        <div
          className="foil-pack-3d relative z-20 w-52 h-74 rounded-2xl overflow-hidden flex flex-col justify-between border border-white/25 select-none transition-transform duration-150 ease-out"
          style={{
            transform: isHovered
              ? `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale3d(1.04, 1.04, 1.04)`
              : 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
          }}
        >
          {/* Dynamic Rainbow Holographic Diffraction Sheen Layer */}
          <div className="rainbow-diffraction absolute inset-0 pointer-events-none z-20" />

          {/* Sweeping Metallic Light Beam */}
          <div className="metallic-light-beam pointer-events-none z-20" />

          {/* Specular Glint that follows mouse */}
          {isHovered && (
            <div
              className="absolute inset-0 pointer-events-none z-30 opacity-60"
              style={{
                background: `radial-gradient(circle 140px at ${tilt.shineX}% ${tilt.shineY}%, rgba(255,255,255,0.45), transparent 70%)`,
              }}
            />
          )}

          {/* Foil Specular Base Texture */}
          <div className="foil-texture absolute inset-0 pointer-events-none z-10 opacity-70" />

          {/* Pack Colored Gradient Theme */}
          <div className={`absolute inset-0 bg-gradient-to-br ${pack.accentGradient} opacity-95`} />

          {/* TOP SERRATED CRIMPED METAL SEAL */}
          <div className="foil-crimp-header relative z-30 h-4.5 w-full flex items-center justify-center border-b border-black/40">
            <div className="w-16 h-1 rounded-full bg-white/40 shadow-sm" />
          </div>

          {/* TEAR NOTCH INDICATORS ("◀ TEAR HERE ▶") */}
          <div className="relative z-30 px-2 py-0.5 flex items-center justify-between text-[8px] font-black tracking-widest text-white/90 border-b border-dashed border-white/40 uppercase bg-black/35 backdrop-blur-xs">
            <span className="text-amber-300">◀ TEAR</span>
            <span className="text-[7.5px] text-white/90 tracking-wider">
              {isWhale ? '★ WHALE SEALED ★' : 'AUTHENTIC FOIL SEAL'}
            </span>
            <span className="text-amber-300">TEAR ▶</span>
          </div>

          {/* EMBOSSED FOIL PACK LOGO & TITLE */}
          <div className="relative z-20 text-center px-3 pt-1">
            <span className="text-[9px] font-black uppercase tracking-widest text-amber-300 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              POKÉMON TCG
            </span>
            <h4 className="text-xs font-black text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] uppercase truncate tracking-tight">
              {pack.name}
            </h4>
          </div>

          {/* CENTER 3D CARD ART WINDOW */}
          <div className="relative z-20 mx-auto my-auto w-32 h-42 rounded-xl overflow-hidden border-2 border-amber-300/70 shadow-2xl bg-black/50 group-hover:scale-105 transition-transform duration-300">
            <img
              src={coverCard?.images.small}
              alt={pack.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent flex items-end p-2">
              <span className="text-[9px] font-black text-amber-300 truncate w-full drop-shadow">
                {pack.featuredPokemon}
              </span>
            </div>
          </div>

          {/* BOTTOM GUARANTEE RIBBON */}
          <div className="relative z-20 text-center py-0.5 bg-black/40 backdrop-blur-xs">
            <span className="text-[9px] font-extrabold text-white tracking-wider drop-shadow uppercase">
              5 ADDITIONAL GAME CARDS
            </span>
          </div>

          {/* BOTTOM SERRATED CRIMPED METAL SEAL */}
          <div className="foil-crimp-footer relative z-30 h-4.5 w-full flex items-center justify-center border-t border-black/40">
            <div className="w-16 h-1 rounded-full bg-white/40 shadow-sm" />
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
        <div
          className={`space-y-2 p-3.5 rounded-2xl border ${
            isWhale
              ? 'bg-amber-950/20 border-amber-500/30'
              : isHighRoller
              ? 'bg-purple-950/20 border-purple-500/30'
              : 'bg-slate-950/70 border-slate-800'
          }`}
        >
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            <span className="flex items-center gap-1.5 text-amber-400">
              <Flame className="w-3.5 h-3.5 text-rose-400" />
              Top Grails Inside
            </span>
            <span className="text-emerald-400 font-mono font-bold">
              Up to ${maxPayout.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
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
                    ${grail.marketValueUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-amber-400 font-bold text-[11px]">
                    +{grail.coinValue.toLocaleString()} 🪙
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Action Controls: 1x, 3x, 5x, 10x */}
        <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
          <div className="flex items-center justify-between text-xs font-semibold px-1">
            <span className="text-slate-400 font-medium">Pack Price</span>
            <div className="flex items-center gap-1.5 text-amber-300 font-mono font-bold text-base">
              <span>{pack.costCoins.toLocaleString()}</span>
              <span className="text-xs text-slate-400 font-sans">
                (${ (pack.costCoins / 1000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-2">
            {/* Primary 1x Rip Button */}
            <button
              onClick={() => onRipClick(pack, 1)}
              className={`col-span-2 flex items-center justify-center gap-1.5 py-3 px-2 rounded-xl font-black text-xs uppercase tracking-wider transition-all duration-150 active:scale-95 shadow-lg ${
                canAfford
                  ? isWhale
                    ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:from-amber-300 hover:to-yellow-300 text-slate-950 shadow-amber-500/30'
                    : 'bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 hover:from-amber-300 hover:to-orange-400 text-slate-950 shadow-amber-500/20'
                  : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30'
              }`}
            >
              <Zap className="w-3.5 h-3.5 fill-current shrink-0" />
              <span>{canAfford ? 'Rip 1x' : 'Get Coins'}</span>
            </button>

            {/* 3x Bundle Rip Button */}
            <button
              onClick={() => onRipClick(pack, 3)}
              title={`Rip 3 packs (${(pack.costCoins * 3).toLocaleString()} Coins)`}
              className={`flex items-center justify-center gap-0.5 py-3 px-1 rounded-xl font-bold text-xs transition-all active:scale-95 border ${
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
              onClick={() => onRipClick(pack, 5)}
              title={`Rip 5 packs (${(pack.costCoins * 5).toLocaleString()} Coins)`}
              className={`flex items-center justify-center gap-0.5 py-3 px-1 rounded-xl font-bold text-xs transition-all active:scale-95 border ${
                coins >= pack.costCoins * 5
                  ? 'bg-indigo-950/70 hover:bg-indigo-900 text-indigo-300 border-indigo-500/40'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-500 border-slate-800'
              }`}
            >
              <span>5x</span>
              <ArrowRight className="w-3 h-3" />
            </button>

            {/* 10x Case Break Button */}
            <button
              onClick={() => onRipClick(pack, 10)}
              title={`Rip 10 packs Case Break (${(pack.costCoins * 10).toLocaleString()} Coins)`}
              className={`flex items-center justify-center gap-0.5 py-3 px-1 rounded-xl font-black text-xs transition-all active:scale-95 border ${
                coins >= pack.costCoins * 10
                  ? 'bg-amber-950/70 hover:bg-amber-900 text-amber-300 border-amber-500/40 shadow-sm'
                  : 'bg-slate-900 hover:bg-slate-800 text-slate-500 border-slate-800'
              }`}
            >
              <span>10x</span>
              <Crown className="w-3 h-3" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export const BoosterPacksView: React.FC<BoosterPacksViewProps> = ({
  onSelectPack,
  coins,
  onOpenCoinStore,
}) => {
  const settings = getAdminSettings();
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [liveDrops] = useState<LiveDrop[]>(INITIAL_LIVE_DROPS);

  const filteredPacks = (selectedFilter === 'all'
    ? BOOSTER_PACKS
    : BOOSTER_PACKS.filter((p) => {
        if (selectedFilter === 'whale') return p.tier === 'whale' || p.costCoins >= 500000;
        if (selectedFilter === 'high_roller') return p.tier === 'high_roller' || (p.costCoins >= 100000 && p.costCoins < 500000);
        if (selectedFilter === 'standard') return p.costCoins < 100000;
        if (selectedFilter === 'vintage') return p.series.toLowerCase().includes('vintage') || p.series.toLowerCase().includes('apex');
        if (selectedFilter === 'modern') return p.series.toLowerCase().includes('scarlet') || p.series.toLowerCase().includes('sword') || p.series.toLowerCase().includes('sun');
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
        {/* Massive Hero Section */}
        <div className="relative rounded-3xl bg-gradient-to-br from-slate-900 via-slate-900/95 to-slate-950 border border-slate-800 p-6 md:p-10 overflow-hidden shadow-2xl">
          <div className="absolute top-0 right-0 w-96 h-96 bg-amber-500/15 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-1/3 w-80 h-80 bg-rose-500/15 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 max-w-4xl space-y-5">
            {/* Top Badges */}
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-bold">
              <span className="px-3 py-1 rounded-full bg-amber-500/15 border border-amber-500/40 text-amber-300 flex items-center gap-1.5 font-mono shadow-sm">
                <Crown className="w-3.5 h-3.5 text-amber-400" />
                <span>PACKS FROM $15 TO $2,000</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 flex items-center gap-1.5 font-mono shadow-sm animate-pulse">
                <DollarSign className="w-3.5 h-3.5" />
                <span>PAYOUTS UP TO $20,000.00 USD</span>
              </span>
              <span className="px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-500/40 text-indigo-300 flex items-center gap-1.5 font-mono">
                <Gem className="w-3.5 h-3.5" />
                <span>14 AUTHENTIC SETS</span>
              </span>
            </div>

            <h1 className="text-3xl md:text-5xl lg:text-6xl font-black tracking-tight text-white font-display text-balance leading-tight">
              Rip High Roller Foil Packs. <br />
              <span className="bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 bg-clip-text text-transparent drop-shadow-sm">
                Pay Out Up to $20,000.00 Grails.
              </span>
            </h1>

            <p className="text-sm md:text-base text-slate-300 leading-relaxed max-w-3xl">
              Engineered with 3D realistic metallic foil wrappers, interactive tilt perspective, authentic Pokémon TCG data, and calibrated high-roller odds. Hunt the mythical <strong className="text-amber-300">$20,000.00 CoroCoro Pikachu Illustrator</strong> or <strong className="text-white">$10,000.00 Shadowless 1st Edition Charizard</strong> with instant on-chain crypto liquidity.
            </p>

            {/* Legal & Fair Notice Bar */}
            <div className="flex items-center gap-2.5 p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800 text-xs text-slate-400">
              <ShieldAlert className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong className="text-slate-200">100% Digital & Verifiable:</strong> Instant sell-backs return liquid PokéCoins directly into your wallet. Build your TCG portfolio and dominate the global leaderboard.
              </span>
            </div>
          </div>
        </div>

        {/* Series & Tier Filter Navigation Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-900 rounded-2xl border border-slate-800">
            {[
              { id: 'all', label: 'All Packs (14)', icon: Layers },
              { id: 'whale', label: '👑 Whale Grails ($500 - $2,000)', icon: Crown },
              { id: 'high_roller', label: '🔥 High Roller ($100 - $250)', icon: Flame },
              { id: 'standard', label: '⚡ Standard Packs ($15 - $25)', icon: Zap },
              { id: 'vintage', label: 'Vintage Classics', icon: Trophy },
              { id: 'modern', label: 'Modern Series', icon: Sparkles },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSelectedFilter(tab.id);
                    sound.playCardFlip();
                  }}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap ${
                    selectedFilter === tab.id
                      ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800/80'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-400 font-medium">
            Showing <span className="text-white font-bold">{filteredPacks.length}</span> Premium Booster Packs
          </div>
        </div>

        {/* 14 Packs Grid with 3D Tilt Graphics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filteredPacks.map((pack) => {
            const canAfford = coins >= pack.costCoins;
            return (
              <TiltPackCard
                key={pack.id}
                pack={pack}
                canAfford={canAfford}
                coins={coins}
                onRipClick={handleRipClick}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
