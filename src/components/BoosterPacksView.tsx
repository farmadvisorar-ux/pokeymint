import React, { useState, useRef, useEffect } from 'react';
import { BoosterPack, LiveDrop, UserProfile } from '../types/pokemon';
import { BOOSTER_PACKS, FREE_WELCOME_PACK, INITIAL_LIVE_DROPS } from '../services/pokemonTcgApi';
import { getAdminSettings } from '../services/adminService';
import {
  Sparkles,
  Zap,
  Flame,
  ShieldCheck,
  ShieldAlert,
  ArrowRight,
  Trophy,
  Crown,
  Layers,
  Gem,
  Gift,
  CheckCircle2,
  X,
  Package,
  TrendingUp,
} from 'lucide-react';
import { sound } from '../utils/audio';
import { JUPITER_BUY_URL, MOONSHOOT_BUY_URL } from './Navbar';

interface BoosterPacksViewProps {
  onSelectPack: (pack: BoosterPack, count: number) => void;
  coins: number;
  onOpenCoinStore: () => void;
  onInspectCard: (cardId: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuthModal?: () => void;
}

// 3D Lastpack-Style Booster Pack Card
const LastpackPackCard: React.FC<{
  pack: BoosterPack;
  canAfford: boolean;
  coins: number;
  currentUser?: UserProfile | null;
  onRipClick: (pack: BoosterPack, count: number) => void;
}> = ({ pack, canAfford, coins, currentUser, onRipClick }) => {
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

    const rotateX = ((y - centerY) / centerY) * -10;
    const rotateY = ((x - centerX) / centerX) * 10;

    setTilt({
      x: rotateX,
      y: rotateY,
      shineX: (x / rect.width) * 100,
      shineY: (y / rect.height) * 100,
    });
  };

  const handleMouseEnter = () => setIsHovered(true);
  const handleMouseLeave = () => {
    setIsHovered(false);
    setTilt({ x: 0, y: 0, shineX: 50, shineY: 50 });
  };

  const coverCard = pack.cardPool.find((c) => c.id === pack.packCoverCardId) || pack.cardPool[0];
  const maxPayout = pack.maxPayoutUsd || pack.topGrailCards[0]?.marketValueUsd || 350;
  const isWhale = pack.tier === 'whale' || pack.costCoins >= 500000;
  const isHighRoller = pack.tier === 'high_roller' || (pack.costCoins >= 100000 && !isWhale);
  const isFree = pack.costCoins === 0 || pack.id === 'welcome-starter-booster';

  return (
    <div
      ref={cardRef}
      id={`pack-${pack.id}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      className={`group relative rounded-3xl bg-gradient-to-b from-[#131622]/90 via-[#0C0E16]/95 to-[#07080C] border transition-all duration-300 flex flex-col overflow-hidden shadow-2xl ${
        isWhale
          ? 'border-amber-500/40 hover:border-[#CCFF00] hover:shadow-[0_20px_50px_rgba(204,255,0,0.2)]'
          : isHighRoller
          ? 'border-purple-500/40 hover:border-[#CCFF00] hover:shadow-[0_20px_50px_rgba(204,255,0,0.2)]'
          : 'border-white/10 hover:border-[#CCFF00]/60 hover:shadow-[0_20px_50px_rgba(204,255,0,0.15)]'
      }`}
    >
      {/* Top Floating Payout Pill */}
      <div
        className={`py-2 px-3 text-center font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 ${
          isWhale
            ? 'bg-gradient-to-r from-amber-500 via-yellow-400 to-amber-600 text-black shadow-md'
            : isHighRoller
            ? 'bg-gradient-to-r from-purple-700 via-indigo-600 to-purple-800 text-white'
            : isFree
            ? 'bg-gradient-to-r from-[#CCFF00] to-emerald-400 text-black font-black'
            : 'bg-black/40 text-slate-300'
        }`}
      >
        {isWhale ? (
          <>
            <Crown className="w-3.5 h-3.5 fill-current animate-bounce" />
            <span>PAYS OUT UP TO ${maxPayout.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</span>
            <Crown className="w-3.5 h-3.5 fill-current animate-bounce" />
          </>
        ) : isHighRoller ? (
          <>
            <Gem className="w-3.5 h-3.5 text-yellow-300" />
            <span>PAYS OUT UP TO ${maxPayout.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</span>
          </>
        ) : isFree ? (
          currentUser?.hasClaimedFreePack ? (
            <div className="flex items-center justify-center gap-1.5 text-slate-400 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
              <span>1/1 FREE PACK CLAIMED ON SIGNUP</span>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-1.5 text-black font-black">
              <Gift className="w-3.5 h-3.5 fill-current" />
              <span>{currentUser ? '1 UNOPENED FREE PACK READY' : '1 FREE WELCOME PACK ON SIGNUP'}</span>
            </div>
          )
        ) : (
          <span className="text-[11px] font-bold text-slate-300 tracking-wide flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#CCFF00]" />
            <span>PAYS OUT UP TO ${maxPayout.toFixed(2)} USD</span>
          </span>
        )}
      </div>

      {/* Floating 3D Booster Pack Stage (Borderless Open Air) */}
      <div className="relative h-92 overflow-hidden flex items-center justify-center p-4 perspective-1000">
        {/* Soft Radial Backlight Aura matching pack */}
        <div
          className="absolute w-72 h-72 rounded-full blur-3xl opacity-25 group-hover:opacity-45 transition-opacity duration-300 pointer-events-none"
          style={{
            background: isWhale
              ? 'radial-gradient(circle, #00F0FF 0%, #3B82F6 50%, transparent 70%)'
              : isFree
              ? 'radial-gradient(circle, #CCFF00 0%, #10B981 50%, transparent 70%)'
              : 'radial-gradient(circle, #A855F7 0%, #6366F1 50%, transparent 70%)',
          }}
        />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 z-30">
          <span className="text-[10px] font-black tracking-wider uppercase px-2.5 py-1 rounded-full bg-black/70 border border-white/10 text-white backdrop-blur-md shadow flex items-center gap-1.5">
            {isWhale && <Crown className="w-3 h-3 text-amber-400 fill-amber-400" />}
            {isHighRoller && <Gem className="w-3 h-3 text-purple-400" />}
            {isFree && <Gift className="w-3 h-3 text-[#CCFF00]" />}
            {!isWhale && !isHighRoller && !isFree && <Sparkles className="w-3 h-3 text-[#CCFF00]" />}
            <span>{pack.badge}</span>
          </span>
        </div>

        {/* Set Code Tag */}
        <div className="absolute top-3 right-3 z-30">
          <span className="text-[10px] font-mono font-bold text-slate-400 bg-black/70 backdrop-blur-md px-2 py-0.5 rounded-full border border-white/10">
            {pack.setNumber}
          </span>
        </div>

        {/* PHYSICAL 3D BOOSTER PACK WRAPPER WITH INTERACTIVE TILT */}
        <div
          className="relative z-20 w-52 h-76 flex items-center justify-center transition-transform duration-150 ease-out select-none"
          style={{
            transform: isHovered
              ? `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale3d(1.08, 1.08, 1.08)`
              : 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
          }}
        >
          <img
            src={
              pack.customPackImage ||
              (pack.costCoins === 0
                ? '/packs/pack-free-welcome.png'
                : pack.costCoins >= 500000
                ? '/packs/pack-whale-2500.png'
                : pack.costCoins >= 50000
                ? '/packs/pack-blue-supernova.png'
                : pack.costCoins >= 25000
                ? '/packs/pack-green-emerald.png'
                : '/packs/pack-purple-explorer.png')
            }
            alt={pack.name}
            className="w-full h-full object-contain drop-shadow-[0_20px_45px_rgba(0,0,0,0.9)] filter group-hover:brightness-105 transition-all"
          />
          {/* Holographic light sweep */}
          <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/10 to-transparent pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity" />
        </div>

        {/* Elliptical Light Pedestal Under Pack */}
        <div className="absolute bottom-2 w-48 h-6 rounded-[100%] bg-[#CCFF00]/15 blur-md pointer-events-none" />
      </div>

      {/* Pack Information Body (Open, Airy, Not Boxed In) */}
      <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <h3 className="text-base font-black text-white group-hover:text-[#CCFF00] transition-colors font-display uppercase tracking-tight">
            {pack.name}
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">
            {pack.description}
          </p>
        </div>

        {/* Dynamic Tier Odds Profile Pill */}
        <div className="flex items-center justify-between text-[10px] font-black uppercase px-3 py-1.5 rounded-full bg-white/5 border border-white/10">
          <span className="text-slate-300 flex items-center gap-1.5">
            <Zap className="w-3.5 h-3.5 text-[#CCFF00]" />
            <span>{pack.oddsRating || (pack.costCoins >= 500000 ? 'Whale Tier Odds' : pack.costCoins >= 50000 ? 'High Roller Odds' : 'Standard Odds')}</span>
          </span>
          {pack.sirRatePercent && (
            <span className="text-[#CCFF00] font-mono font-black">
              {pack.sirRatePercent}% SIR Chance
            </span>
          )}
        </div>

        {/* Top Grails Shelf (Open Layout) */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-wider pb-1">
            <span className="flex items-center gap-1.5 text-white">
              <Flame className="w-3.5 h-3.5 text-[#CCFF00]" />
              Top Grails Inside
            </span>
            <span className="text-[#CCFF00] font-mono font-black">
              Up to ${maxPayout.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
          </div>

          <div className="space-y-1 text-xs">
            {pack.topGrailCards.slice(0, 3).map((grail, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between text-slate-300 hover:text-white transition-colors"
              >
                <span className="truncate pr-2 font-medium text-[11px] text-slate-300">
                  {grail.name}
                </span>
                <span className="font-mono text-[#CCFF00] font-bold text-[11px] shrink-0">
                  ${grail.marketValueUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Action Controls: 1x, 3x, 5x, 10x or Free Claim */}
        <div className="space-y-3 pt-3 border-t border-white/10">
          <div className="flex items-center justify-between text-xs font-bold px-1">
            <span className="text-slate-400 uppercase text-[11px] tracking-wider">Pack Price</span>
            {isFree ? (
              <span className="text-[#CCFF00] font-mono font-black text-sm uppercase tracking-wide flex items-center gap-1">
                <Gift className="w-3.5 h-3.5" /> 100% FREE ($7.45)
              </span>
            ) : (
              <div className="flex items-center gap-1.5 font-mono font-black text-base text-white">
                <span className="text-[#CCFF00]">{pack.costCoins.toLocaleString()}</span>
                <span className="text-xs text-slate-400 font-sans font-bold">
                  (${ (pack.costCoins / 1000).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) })
                </span>
              </div>
            )}
          </div>

          {isFree ? (
            currentUser?.hasClaimedFreePack ? (
              <button
                disabled
                className="w-full py-3.5 px-3 rounded-xl font-bold text-xs uppercase tracking-wider bg-[#10121A] text-slate-500 border border-white/5 flex items-center justify-center gap-2 cursor-not-allowed select-none"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                <span>✓ 1/1 Free Pack Claimed</span>
              </button>
            ) : !currentUser ? (
              <button
                onClick={() => onRipClick(pack, 1)}
                className="w-full py-3.5 px-3 rounded-xl font-black text-xs uppercase tracking-wider lastpack-btn-lime flex items-center justify-center gap-2 active:scale-95 shadow-xl shadow-[#CCFF00]/30 cursor-pointer"
              >
                <Gift className="w-4 h-4 fill-current" />
                <span>Sign Up to Claim 1 Free Pack</span>
              </button>
            ) : (
              <button
                onClick={() => onRipClick(pack, 1)}
                className="w-full py-3.5 px-3 rounded-xl font-black text-xs uppercase tracking-wider lastpack-btn-lime flex items-center justify-center gap-2 active:scale-95 shadow-xl shadow-[#CCFF00]/30 cursor-pointer"
              >
                <Zap className="w-4 h-4 fill-current" />
                <span>Rip Your 1 Free Welcome Pack</span>
              </button>
            )
          ) : (
            <div className="grid grid-cols-5 gap-2">
              {/* Primary 1x Rip Button (Solid Neon Lime Lastpack Style) */}
              <button
                onClick={() => onRipClick(pack, 1)}
                className={`col-span-2 flex items-center justify-center gap-1.5 py-3 px-2 rounded-xl font-black text-xs uppercase tracking-wider transition-all duration-150 active:scale-95 shadow-lg cursor-pointer ${
                  canAfford
                    ? 'lastpack-btn-lime shadow-[#CCFF00]/25'
                    : 'bg-[#181B26] hover:bg-[#202433] text-slate-300 border border-[#2B3042]'
                }`}
              >
                <Zap className="w-3.5 h-3.5 fill-current shrink-0" />
                <span>{canAfford ? 'Rip 1x' : 'Get Coins'}</span>
              </button>

              {/* 3x Bundle Rip Button */}
              <button
                onClick={() => onRipClick(pack, 3)}
                title={`Rip 3 packs (${(pack.costCoins * 3).toLocaleString()} Coins)`}
                className={`flex items-center justify-center gap-0.5 py-3 px-1 rounded-xl font-black text-xs transition-all active:scale-95 border cursor-pointer ${
                  coins >= pack.costCoins * 3
                    ? 'bg-[#12141D] hover:bg-[#1A1D2B] text-white border-white/10'
                    : 'bg-[#0E1017] text-slate-500 border-white/5'
                }`}
              >
                <span>3x</span>
              </button>

              {/* 5x Mega Rip Button */}
              <button
                onClick={() => onRipClick(pack, 5)}
                title={`Rip 5 packs (${(pack.costCoins * 5).toLocaleString()} Coins)`}
                className={`flex items-center justify-center gap-0.5 py-3 px-1 rounded-xl font-black text-xs transition-all active:scale-95 border cursor-pointer ${
                  coins >= pack.costCoins * 5
                    ? 'bg-[#12141D] hover:bg-[#1A1D2B] text-white border-white/10'
                    : 'bg-[#0E1017] text-slate-500 border-white/5'
                }`}
              >
                <span>5x</span>
              </button>

              {/* 10x Case Break Button */}
              <button
                onClick={() => onRipClick(pack, 10)}
                title={`Rip 10 packs Case Break (${(pack.costCoins * 10).toLocaleString()} Coins)`}
                className={`flex items-center justify-center gap-0.5 py-3 px-1 rounded-xl font-black text-xs transition-all active:scale-95 border cursor-pointer ${
                  coins >= pack.costCoins * 10
                    ? 'bg-[#181B26] hover:bg-[#222636] text-[#CCFF00] border-[#CCFF00]/40 shadow-sm'
                    : 'bg-[#0E1017] text-slate-500 border-white/5'
                }`}
              >
                <span>10x</span>
                <Crown className="w-3 h-3 text-[#CCFF00]" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export const BoosterPacksView: React.FC<BoosterPacksViewProps> = ({
  onSelectPack,
  coins,
  onOpenCoinStore,
  onInspectCard,
  currentUser,
  onOpenAuthModal,
}) => {
  const settings = getAdminSettings();
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [liveFilter, setLiveFilter] = useState<'live' | '24h' | '7d'>('live');
  const [liveDrops] = useState<LiveDrop[]>(INITIAL_LIVE_DROPS);
  const [showPackToast, setShowPackToast] = useState<boolean>(true);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState<boolean>(false);

  const packsRef = useRef<HTMLDivElement>(null);

  const scrollToPacks = () => {
    sound.playCardFlip();
    if (packsRef.current) {
      packsRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const scrollToPack = (packId: string) => {
    sound.playCardFlip();
    const el = document.getElementById(`pack-${packId}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      el.classList.add('ring-2', 'ring-[#CCFF00]');
      setTimeout(() => el.classList.remove('ring-2', 'ring-[#CCFF00]'), 2500);
    }
  };

  const filteredPacks = BOOSTER_PACKS.filter((p) => {
    const isFree = p.id === 'welcome-starter-booster' || p.costCoins === 0;
    // Strictly ONLY 1 free pack per user on signup: once claimed, do not display in catalog
    if (isFree && currentUser?.hasClaimedFreePack) {
      return false;
    }

    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'welcome') return isFree;
    if (selectedFilter === 'whale') return p.tier === 'whale' || p.costCoins >= 500000;
    if (selectedFilter === 'high_roller') return p.tier === 'high_roller' || (p.costCoins >= 100000 && p.costCoins < 500000);
    if (selectedFilter === 'standard') return p.costCoins < 100000 && p.costCoins > 0;
    if (selectedFilter === 'vintage') return p.series.toLowerCase().includes('vintage') || p.series.toLowerCase().includes('apex');
    return true;
  }).map((p) => ({
    ...p,
    costCoins: p.costCoins === 0 ? 0 : Math.max(p.costCoins, settings.minPackCostCoins),
  }));

  const handleRipClick = (pack: BoosterPack, count: number) => {
    const isFree = pack.costCoins === 0 || pack.id === 'welcome-starter-booster';
    const effectiveCost = isFree ? 0 : Math.max(pack.costCoins, settings.minPackCostCoins);
    const totalCost = effectiveCost * count;
    if (!isFree && coins < totalCost) {
      sound.playCardFlip();
      onOpenCoinStore();
      return;
    }
    sound.playCardSlide();
    onSelectPack({ ...pack, costCoins: effectiveCost }, count);
  };

  return (
    <div className="space-y-8 pb-20">
      <div className="max-w-7xl mx-auto px-4 md:px-8 space-y-8 pt-4">
        {/* HERO SECTION MATCHING LASTPACK IDENTICALLY */}
        <div className="relative rounded-3xl bg-[#0D0E14] border border-[#1C1F2B] p-6 sm:p-10 lg:p-14 overflow-hidden shadow-2xl lastpack-grid">
          {/* Subtle Accent Glows */}
          <div className="absolute top-0 right-1/4 w-96 h-96 bg-[#CCFF00]/5 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-80 h-80 bg-purple-600/10 rounded-full blur-3xl pointer-events-none" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left Column: Text & CTAs */}
            <div className="lg:col-span-7 space-y-5">
              {/* Capsule Pills: Fair Odds, Jupiter & MoonShoot */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#12141C] border border-[#242738] text-[11px] font-black uppercase text-white tracking-widest">
                  <span className="text-[#CCFF00]">100% SELL BACK</span>
                  <span className="text-slate-600">•</span>
                  <span className="text-slate-300">PROVABLY FAIR</span>
                </div>

                <a
                  href={JUPITER_BUY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-cyan-950/80 to-blue-950/80 border border-cyan-500/40 text-[11px] font-black uppercase tracking-wider text-cyan-200 shadow-md hover:border-cyan-400 transition-colors"
                >
                  <span className="text-cyan-300">🪐 Jupiter</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-[#CCFF00]">Now For Sale</span>
                </a>

                <a
                  href={MOONSHOOT_BUY_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-gradient-to-r from-purple-950/80 to-indigo-950/80 border border-purple-500/40 text-[11px] font-black uppercase tracking-wider text-purple-200 shadow-md hover:border-purple-400 transition-colors"
                >
                  <span className="text-amber-300">🌕 MoonShoot</span>
                  <span className="text-slate-500">·</span>
                  <span className="text-[#CCFF00]">Live Listed</span>
                </a>
              </div>

              {/* Massive Impact Title */}
              <h1 className="text-5xl sm:text-6xl lg:text-7xl font-black uppercase tracking-tight text-white leading-[1.05] font-display">
                RIP PACKS <br />
                GET REAL CARDS
              </h1>

              <p className="text-sm md:text-base text-slate-300 leading-relaxed max-w-xl font-medium">
                The premier digital trading card game mystery pack platform. Rip packs online, reveal authentic Pokémon cards, keep grails in your stash, or instant sell-back at 100% fair market credit!
              </p>

              {/* CTAs matching Lastpack */}
              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  onClick={scrollToPacks}
                  className="lastpack-btn-lime px-7 py-3.5 rounded-lg flex items-center gap-2.5 text-xs font-black uppercase tracking-wider shadow-lg shadow-[#CCFF00]/25 active:scale-95 cursor-pointer"
                >
                  <Layers className="w-4 h-4" />
                  <span>RIP A PACK</span>
                </button>

                <button
                  onClick={() => setIsHowItWorksOpen(true)}
                  className="lastpack-btn-secondary px-7 py-3.5 rounded-lg flex items-center gap-2 text-xs font-black uppercase tracking-wider active:scale-95 cursor-pointer"
                >
                  <span>HOW IT WORKS</span>
                </button>
              </div>
            </div>

            {/* Right Column: 3D Standing Packs Cluster with Swirling Ribbons */}
            <div className="lg:col-span-5 flex items-center justify-center relative">
              <div className="relative w-full max-w-md lg:max-w-lg">
                <img
                  src="/packs/hero-trio.png"
                  alt="Lastpack 3D Booster Packs"
                  className="w-full h-auto object-contain drop-shadow-[0_20px_40px_rgba(0,0,0,0.9)] hover:scale-105 transition-transform duration-500 select-none"
                />
              </div>
            </div>
          </div>
        </div>

        {/* DUAL FEATURED BANNERS: JUPITER & MOONSHOOT */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Banner 1: POKEY Coin Now Live on Jupiter */}
          <div className="relative rounded-3xl overflow-hidden border border-[#232738] border-l-4 border-l-[#CCFF00] bg-gradient-to-br from-[#0B0E17] via-[#10192A] to-[#0A0D15] p-5 sm:p-6 shadow-2xl group transition-all duration-300 hover:border-[#CCFF00]/60 flex flex-col justify-between">
            <div className="absolute -top-20 -right-20 w-56 h-56 bg-[#CCFF00]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex items-start gap-4 sm:gap-5 mb-5">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-2xl overflow-hidden border-2 border-[#CCFF00]/50 shadow-[0_0_20px_rgba(204,255,0,0.3)] group-hover:scale-105 transition-transform duration-300">
                <img
                  src="/pokey-coin-jupiter.webp"
                  alt="POKEY Coin Now Live on Jupiter"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent pointer-events-none" />
              </div>
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 relative shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#CCFF00] opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#CCFF00]"></span>
                  </span>
                  <span className="text-[10px] font-black uppercase text-[#CCFF00] tracking-wider bg-[#CCFF00]/15 border border-[#CCFF00]/30 px-2 py-0.5 rounded-full">
                    🪐 Solana DEX
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black uppercase tracking-tight text-white font-display">
                  Now Live on <span className="text-[#CCFF00] drop-shadow-[0_0_10px_rgba(204,255,0,0.5)]">Jupiter</span>
                </h3>
                <p className="text-xs text-slate-300 line-clamp-2 font-medium">
                  POKEY Coin is officially live and trading on Jupiter! Swap tokens and power your pack rips on Solana.
                </p>
              </div>
            </div>
            <div className="relative z-10 flex items-center justify-between pt-2 border-t border-white/5">
              <span className="text-[11px] font-bold text-slate-400">Deep Solana Liquidity</span>
              <a
                href={JUPITER_BUY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="lastpack-btn-lime px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-[#CCFF00]/20 active:scale-95 cursor-pointer hover:scale-105 transition-transform"
              >
                <span>BUY ON JUPITER</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Banner 2: POKEYmint.com Coin on MoonShoot */}
          <div className="relative rounded-3xl overflow-hidden border border-[#232738] border-l-4 border-l-amber-400 bg-gradient-to-br from-[#0C0B17] via-[#1B132E] to-[#0A0914] p-5 sm:p-6 shadow-2xl group transition-all duration-300 hover:border-amber-400/60 flex flex-col justify-between">
            <div className="absolute -top-20 -right-20 w-56 h-56 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex items-start gap-4 sm:gap-5 mb-5">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-2xl overflow-hidden border-2 border-amber-400/50 bg-gradient-to-br from-[#1E1435] via-[#2A1647] to-[#120B22] flex items-center justify-center text-3xl sm:text-4xl shadow-[0_0_20px_rgba(245,158,11,0.3)] group-hover:scale-105 transition-transform duration-300 select-none">
                <span className="transform -translate-y-1 inline-block">🌕</span>
                <span className="absolute -top-1 -right-1 text-sm">🚀</span>
              </div>
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 relative shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
                  </span>
                  <span className="text-[10px] font-black uppercase text-amber-300 tracking-wider bg-amber-950/70 border border-amber-400/30 px-2 py-0.5 rounded-full">
                    🌕 Official Listing
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black uppercase tracking-tight text-white font-display">
                  Listed on <span className="text-amber-300 drop-shadow-[0_0_10px_rgba(245,158,11,0.5)]">MoonShoot</span>
                </h3>
                <p className="text-xs text-slate-300 line-clamp-2 font-medium">
                  POKEYmint.com Coin is officially trading on MoonShoot! Jump in early and join the moon mission.
                </p>
              </div>
            </div>
            <div className="relative z-10 flex items-center justify-between pt-2 border-t border-white/5">
              <span className="text-[11px] font-bold text-slate-400">Official Token Launch</span>
              <a
                href={MOONSHOOT_BUY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-black px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 shadow-md shadow-amber-500/20 active:scale-95 cursor-pointer hover:scale-105 transition-transform"
              >
                <span>BUY ON MOONSHOOT</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* LIVE PULLS SECTION (Matching Lastpack Screenshot Identically!) */}
        <div className="space-y-3.5">
          {/* Header Row: Live Pulls + Filter Pills */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5 text-sm font-black uppercase tracking-wider text-white">
              <span className="w-2.5 h-2.5 rounded-full bg-[#22C55E] shadow-[0_0_10px_#22C55E] lp-live-dot" />
              <span>LIVE PULLS</span>
            </div>

            <div className="flex items-center gap-1.5 bg-[#10121A] border border-[#1E2230] p-1 rounded-lg text-xs font-bold uppercase">
              <button
                onClick={() => setLiveFilter('live')}
                className={`px-3 py-1 rounded-md text-[11px] font-black transition-all ${
                  liveFilter === 'live'
                    ? 'bg-[#CCFF00] text-black shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                LIVE
              </button>
              <button
                onClick={() => setLiveFilter('24h')}
                className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all ${
                  liveFilter === '24h'
                    ? 'bg-[#CCFF00] text-black shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                TOP 24H
              </button>
              <button
                onClick={() => setLiveFilter('7d')}
                className={`px-3 py-1 rounded-md text-[11px] font-bold transition-all ${
                  liveFilter === '7d'
                    ? 'bg-[#CCFF00] text-black shadow-sm'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                TOP 7D
              </button>
            </div>
          </div>

          {/* Cards Carousel (Matching Lastpack Screenshot Identically: Borderless, Floating, Unboxed) */}
          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar scroll-smooth py-2">
            {liveDrops.map((drop) => (
              <div
                key={drop.id}
                onClick={() => {
                  sound.playCardFlip();
                  if (onInspectCard) onInspectCard(drop.id);
                }}
                className="w-40 sm:w-44 md:w-48 shrink-0 flex flex-col group cursor-pointer select-none"
              >
                {/* The Unboxed Card Element */}
                <div className="relative aspect-[2.5/3.5] rounded-xl sm:rounded-2xl overflow-hidden shadow-2xl border border-white/10 group-hover:border-[#CCFF00] group-hover:shadow-[0_0_30px_rgba(204,255,0,0.35)] transition-all duration-300 bg-[#0A0B10]">
                  <img
                    src={drop.cardImage}
                    alt={drop.cardName}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 card-img-crisp"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.pokemontcg.io/swsh7/215.png';
                    }}
                  />

                  {/* Holographic Specular Sheen on Hover */}
                  <div className="holographic-specular opacity-0 group-hover:opacity-75 transition-opacity duration-300" />

                  {/* Top Right Pill: Timestamp with Green Dot (Exact Lastpack Screenshot Match) */}
                  <div className="absolute top-2 right-2 z-20">
                    <span className="text-[10px] font-black uppercase text-white bg-black/85 backdrop-blur-md px-2.5 py-0.5 rounded-full border border-white/20 flex items-center gap-1.5 shadow-md">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E] shadow-[0_0_6px_#22C55E]" />
                      <span>{drop.timeAgo.toUpperCase()}</span>
                    </span>
                  </div>

                  {/* Bottom Translucent Glass Pill: EST Price & Username (Exact Lastpack Match) */}
                  <div className="absolute bottom-2 inset-x-2 z-20 bg-black/85 backdrop-blur-md px-2.5 py-1.5 rounded-lg border border-white/15 flex items-center justify-between text-[10px] font-mono shadow-lg">
                    <span className="text-white font-extrabold tracking-wide">
                      EST: <span className="text-white font-black">${drop.marketPriceUsd.toFixed(2)}</span>
                    </span>
                    <span className="text-slate-400 font-bold uppercase truncate max-w-[65px]">
                      BY: {drop.trainer.substring(0, 6).toUpperCase()}..
                    </span>
                  </div>
                </div>

                {/* Subtitle Underneath: Clean Open Text Outside Container */}
                <div className="pt-2 px-0.5 text-left">
                  <span className="text-[11px] font-mono font-bold text-white group-hover:text-[#CCFF00] uppercase tracking-tight truncate block transition-colors">
                    {drop.setCode || '2026 POKEMINT TCG'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Free Starter Pack Welcome Bar for Unregistered / Unclaimed Users */}
        {currentUser && !currentUser.hasClaimedFreePack ? (
          <div className="relative rounded-2xl bg-gradient-to-r from-purple-950/80 via-[#10121A] to-indigo-950/80 border-2 border-[#CCFF00]/60 p-5 md:p-6 shadow-2xl overflow-hidden flex flex-col md:flex-row items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-[#CCFF00]/15 border border-[#CCFF00]/40 flex items-center justify-center text-[#CCFF00] shrink-0 shadow-lg">
                <Gift className="w-7 h-7" />
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-black bg-[#CCFF00] text-black">
                    🎁 1 FREE WELCOME PACK READY
                  </span>
                  <span className="text-xs text-slate-400 font-mono">Value: $7.45 USD</span>
                </div>
                <h2 className="text-lg md:text-xl font-black text-white font-display uppercase tracking-tight">
                  Welcome, Trainer {currentUser.username}! Your free pack is waiting.
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed max-w-2xl">
                  Rip your complimentary 5-card booster on the house! Pull guaranteed real Pokémon cards strictly worth up to <strong className="text-[#CCFF00]">$7.45 USD</strong>. Yours to keep in your Stash or instant sell-back!
                </p>
              </div>
            </div>
            <button
              onClick={() => onSelectPack(FREE_WELCOME_PACK, 1)}
              className="lastpack-btn-lime w-full md:w-auto px-6 py-3.5 rounded-lg text-xs font-black uppercase tracking-wider shrink-0 flex items-center justify-center gap-2 active:scale-95 shadow-lg shadow-[#CCFF00]/25 cursor-pointer"
            >
              <Gift className="w-4 h-4 fill-current" />
              <span>Rip 1 Free Pack Now</span>
            </button>
          </div>
        ) : !currentUser ? (
          <div className="relative rounded-2xl bg-[#10121A] border border-[#222636] p-4 md:p-5 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-[#CCFF00]/15 border border-[#CCFF00]/30 flex items-center justify-center text-[#CCFF00] shrink-0">
                <Gift className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#CCFF00] tracking-wider block">SIGNUP BONUS</span>
                <h3 className="text-base font-black text-white uppercase tracking-tight">
                  New users get 1 free pack on signup!
                </h3>
                <p className="text-xs text-slate-400">
                  Join in seconds and rip your complimentary 5-card welcome booster with real tradeable cards.
                </p>
              </div>
            </div>
            <button
              onClick={onOpenAuthModal}
              className="lastpack-btn-lime w-full md:w-auto px-5 py-2.5 rounded-lg text-xs font-black uppercase tracking-wider shrink-0 flex items-center justify-center gap-2 active:scale-95 shadow-md cursor-pointer"
            >
              <span>Join Now &amp; Claim Pack</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : null}

        {/* Series & Category Filter Navigation Tabs */}
        <div ref={packsRef} className="flex flex-wrap items-center justify-between gap-4 border-b border-[#1E2230] pb-4 pt-4">
          <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[#0D0F16] rounded-xl border border-[#1E2230]">
            {[
              { id: 'all', label: 'All Packs', icon: Layers },
              ...(!currentUser?.hasClaimedFreePack ? [{ id: 'welcome', label: '🎁 1 Free Starter Pack', icon: Gift }] : []),
              { id: 'whale', label: '👑 Whale Tier ($500 - $2,500)', icon: Crown },
              { id: 'high_roller', label: '🔥 High Roller ($100 - $250)', icon: Flame },
              { id: 'standard', label: '⚡ Popular ($15 - $25)', icon: Zap },
              { id: 'vintage', label: 'Vintage Grails', icon: Trophy },
            ].map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSelectedFilter(tab.id);
                    sound.playCardFlip();
                  }}
                  className={`flex items-center gap-2 px-4 py-2 text-xs font-black uppercase tracking-wider rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                    selectedFilter === tab.id
                      ? 'bg-[#CCFF00] text-black shadow-md shadow-[#CCFF00]/20'
                      : 'text-slate-400 hover:text-white hover:bg-[#151722]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="text-xs text-slate-400 font-bold uppercase tracking-wider">
            Showing <span className="text-white font-mono font-black">{filteredPacks.length}</span> Packs
          </div>
        </div>

        {/* 16 Packs Grid with 3D Tilt Graphics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredPacks.map((pack) => {
            const canAfford = pack.costCoins === 0 || coins >= pack.costCoins;
            return (
              <LastpackPackCard
                key={pack.id}
                pack={pack}
                canAfford={canAfford}
                coins={coins}
                currentUser={currentUser}
                onRipClick={handleRipClick}
              />
            );
          })}
        </div>
      </div>

      {/* FLOATING BOTTOM-RIGHT DUAL LISTING TOAST WITH SLIGHT FLOATING & GLOW ANIMATION */}
      {showPackToast && (
        <div className="fixed bottom-6 right-4 sm:right-6 z-40 bg-gradient-to-r from-[#0E1017]/98 via-[#131A26]/98 to-[#0E1017]/98 border border-[#2A2E42] border-t-2 border-t-[#CCFF00] rounded-2xl p-4 shadow-2xl flex items-center gap-3.5 max-w-md backdrop-blur-md animate-float-subtle animate-pulse-glow-lime group transition-all duration-300">
          {/* POKEY Coin Photo Thumbnail */}
          <div className="relative w-14 h-14 shrink-0 rounded-xl overflow-hidden border border-[#CCFF00]/50 shadow-md group-hover:scale-105 transition-transform">
            <img
              src="/pokey-coin-jupiter.webp"
              alt="POKEY Coin"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent pointer-events-none" />
          </div>

          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="flex h-1.5 w-1.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#CCFF00] opacity-75"></span>
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#CCFF00]"></span>
              </span>
              <span className="text-[10px] font-black uppercase text-[#CCFF00] tracking-wider block">
                TOKEN LISTINGS LIVE
              </span>
            </div>
            <h4 className="text-sm font-black text-white uppercase tracking-tight truncate flex items-center gap-1">
              <span>POKEY Coin</span>
            </h4>
            <p className="text-xs text-slate-300 font-bold tracking-wide truncate">
              Buy on <span className="text-cyan-300">Jupiter</span> &amp; <span className="text-amber-300">MoonShoot</span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-1.5 shrink-0">
            <a
              href={JUPITER_BUY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="lastpack-btn-lime text-[11px] font-black uppercase px-3 py-1.5 rounded-lg shrink-0 whitespace-nowrap active:scale-95 cursor-pointer shadow-md shadow-[#CCFF00]/20 hover:scale-105 transition-transform"
            >
              JUPITER
            </a>
            <a
              href={MOONSHOOT_BUY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-400/40 text-[11px] font-black uppercase px-2.5 py-1.5 rounded-lg shrink-0 whitespace-nowrap active:scale-95 cursor-pointer hover:scale-105 transition-transform"
            >
              MOONSHOOT
            </a>
          </div>
          <button
            onClick={() => setShowPackToast(false)}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
            title="Dismiss announcement"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* "HOW IT WORKS" MODAL */}
      {isHowItWorksOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-[#0E1017] border border-[#242838] rounded-2xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setIsHowItWorksOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-8 h-8 rounded-lg bg-[#CCFF00]/15 flex items-center justify-center text-[#CCFF00]">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-tight">How Lastpack Works</h3>
                <p className="text-xs text-slate-400">Rip digital packs, get real cards, 100% instant sell-back.</p>
              </div>
            </div>

            <div className="space-y-4 text-xs text-slate-300">
              <div className="p-3.5 rounded-xl bg-[#12141C] border border-[#1E2230] space-y-1">
                <span className="text-[#CCFF00] font-black uppercase tracking-wider block text-[10px]">STEP 1: CHOOSE A PACK</span>
                <p>Pick from vintage classics, modern popular sets, or high-roller whale tiers ($15 up to $2,500).</p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#12141C] border border-[#1E2230] space-y-1">
                <span className="text-[#CCFF00] font-black uppercase tracking-wider block text-[10px]">STEP 2: DIGITAL RIP ANIMATION</span>
                <p>Rip your booster with authentic physics, reveals, and real TCG market value data on every pull.</p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#12141C] border border-[#1E2230] space-y-1">
                <span className="text-[#CCFF00] font-black uppercase tracking-wider block text-[10px]">STEP 3: STASH OR 100% SELL-BACK</span>
                <p>Store hits in your digital vault/stash or instantly sell them back for 100% coin credit to rip again or cash out via crypto.</p>
              </div>
            </div>

            <div className="pt-5">
              <button
                onClick={() => setIsHowItWorksOpen(false)}
                className="lastpack-btn-lime w-full py-3 rounded-lg text-xs font-black uppercase tracking-wider shadow-lg active:scale-95 cursor-pointer"
              >
                GOT IT · LET'S RIP
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
