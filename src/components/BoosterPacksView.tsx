import React, { useState, useRef, useEffect } from 'react';
import { BoosterPack, LiveDrop, UserProfile } from '../types/pokemon';
import {
  BOOSTER_PACKS,
  FREE_WELCOME_PACK,
  INITIAL_LIVE_DROPS,
  TOP_24H_DROPS,
  TOP_7D_DROPS,
  LIVE_PULL_TOTAL_CARDS,
  generateLivePullDrop,
} from '../services/pokemonTcgApi';
import { getAdminSettings } from '../services/adminService';
import { useLiveSolPrice, formatSolAmount } from '../hooks/useLiveSolPrice';
import {
  Sparkles,
  Zap,
  Flame,
  ArrowRight,
  Trophy,
  Crown,
  Layers,
  Gem,
  Gift,
  CheckCircle2,
  X,
  ShieldCheck,
  Wallet,
  Music,
  Eye,
  Users,
  Activity,
  Lock,
  Cpu,
  ChevronDown,
} from 'lucide-react';
import { sound } from '../utils/audio';
import { JUPITER_BUY_URL, MOONSHOOT_BUY_URL, SolanaMark } from './Navbar';
import { PackExplorerModal } from './PackExplorerModal';

interface BoosterPacksViewProps {
  onSelectPack: (pack: BoosterPack, count: number) => void;
  coins: number;
  onOpenCoinStore: () => void;
  onInspectCard: (cardId: string) => void;
  currentUser?: UserProfile | null;
  onOpenAuthModal?: () => void;
}

// Next-Gen 3D Holographic Booster Pack Card with Cursor-Reactive Specular Shader
const NextGenPackCard: React.FC<{
  pack: BoosterPack;
  canAfford: boolean;
  coins: number;
  solPriceUsd: number;
  currentUser?: UserProfile | null;
  staggerIndex?: number;
  onRipClick: (pack: BoosterPack, count: number) => void;
  onExploreClick: (pack: BoosterPack) => void;
}> = ({
  pack,
  canAfford,
  coins,
  solPriceUsd,
  currentUser,
  staggerIndex = 0,
  onRipClick,
  onExploreClick,
}) => {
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

  const handleMouseEnter = () => setIsHovered(true);
  const handleMouseLeave = () => {
    setIsHovered(false);
    setTilt({ x: 0, y: 0, shineX: 50, shineY: 50 });
  };

  const maxPayout = pack.maxPayoutUsd || pack.topGrailCards[0]?.marketValueUsd || 350;
  const packUsd = pack.costCoins / 1000;
  const isSovereign750k = pack.id === 'sovereign-750k-pack';
  const isSovereign = pack.tier === 'sovereign' || pack.costCoins >= 100000000;
  const isWhale = !isSovereign && (pack.tier === 'whale' || pack.costCoins >= 2500000);
  const isHighRoller = !isSovereign && !isWhale && (pack.tier === 'high_roller' || pack.costCoins >= 100000);
  const isFree = pack.costCoins === 0 || pack.id === 'welcome-starter-booster';

  const packImgSrc =
    pack.customPackImage ||
    (isFree
      ? '/packs/pack-free-starter.jpg'
      : isSovereign
      ? '/packs/pack-750k-sovereign.jpg'
      : pack.costCoins >= 2500000
      ? '/packs/pack-2500-supernova.jpg'
      : pack.costCoins >= 500000
      ? '/packs/pack-500-goldstar.jpg'
      : pack.costCoins >= 100000
      ? '/packs/pack-100-moonbreon.jpg'
      : '/packs/pack-standard-obsidian.jpg');

  const isStudioJpg = packImgSrc.endsWith('.jpg');

  return (
    <div
      ref={cardRef}
      id={`pack-${pack.id}`}
      onMouseMove={handleMouseMove}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      style={{ animationDelay: `${(staggerIndex % 9) * 45}ms` }}
      className={`group relative rounded-3xl flex flex-col overflow-hidden animate-card-spring ${
        isSovereign750k
          ? 'border-beam-gold pack-card-sovereign-interactive ring-1 ring-amber-400/25'
          : isSovereign
          ? 'border-beam-gold pack-card-sovereign-interactive'
          : isWhale
          ? 'border-beam-emerald pack-card-interactive'
          : 'pack-card-obsidian pack-card-interactive'
      }`}
    >
      {/* Dynamic Cursor-Tracked Specular Glow Across Entire Card Surface */}
      <div
        className="pointer-events-none absolute inset-0 transition-opacity duration-300 z-10"
        style={{
          opacity: isHovered ? 0.9 : 0,
          background: `radial-gradient(360px circle at ${tilt.shineX}% ${tilt.shineY}%, ${
            isSovereign
              ? 'rgba(250, 204, 21, 0.16)'
              : isWhale
              ? 'rgba(20, 241, 149, 0.14)'
              : 'rgba(204, 255, 0, 0.12)'
          }, transparent 60%)`,
        }}
      />

      {/* Top Payout Header Ribbon */}
      <div
        className={`relative z-20 py-2.5 px-3 text-center font-black text-[11px] uppercase tracking-wider flex items-center justify-center gap-1.5 ${
          isSovereign750k
            ? 'bg-gradient-to-r from-amber-500 via-yellow-300 to-amber-500 text-black shadow-lg'
            : isSovereign
            ? 'bg-gradient-to-r from-amber-600/90 via-amber-400 to-amber-600/90 text-black'
            : isWhale
            ? 'bg-gradient-to-r from-cyan-950 via-emerald-900/90 to-cyan-950 text-[#14F195] border-b border-[#14F195]/30'
            : isHighRoller
            ? 'bg-gradient-to-r from-purple-900 via-indigo-800 to-purple-900 text-white'
            : isFree
            ? 'bg-gradient-to-r from-[#CCFF00] to-[#14F195] text-black'
            : 'bg-black/50 text-slate-300 border-b border-white/5'
        }`}
      >
        {isSovereign ? (
          <>
            <Crown className="w-3.5 h-3.5 fill-current" />
            <span>
              PAYS OUT UP TO $
              {maxPayout.toLocaleString('en-US', {
                maximumFractionDigits: 0,
              })}{' '}
              USD
            </span>
            <Crown className="w-3.5 h-3.5 fill-current" />
          </>
        ) : isWhale ? (
          <>
            <Gem className="w-3.5 h-3.5 text-[#14F195]" />
            <span>
              PAYS OUT UP TO ${maxPayout.toLocaleString('en-US', { maximumFractionDigits: 0 })} USD
            </span>
          </>
        ) : isHighRoller ? (
          <>
            <Flame className="w-3.5 h-3.5 text-amber-300" />
            <span>
              PAYS OUT UP TO ${maxPayout.toLocaleString('en-US', { maximumFractionDigits: 0 })} USD
            </span>
          </>
        ) : isFree ? (
          currentUser?.hasClaimedFreePack ? (
            <div className="flex items-center justify-center gap-1.5 text-slate-800 font-bold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>1/1 FREE PACK CLAIMED ON SIGNUP</span>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-1.5 text-black font-black">
              <Gift className="w-3.5 h-3.5 fill-current" />
              <span>
                {currentUser ? '1 UNOPENED FREE PACK READY' : '1 FREE WELCOME PACK ON SIGNUP'}
              </span>
            </div>
          )
        ) : (
          <span className="text-[11px] font-bold text-slate-300 tracking-wide flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-[#CCFF00]" />
            <span>PAYS OUT UP TO ${maxPayout.toFixed(2)} USD</span>
          </span>
        )}
      </div>

      {/* Floating 3D Booster Pack Stage */}
      <div className="relative h-88 overflow-hidden flex items-center justify-center p-4 perspective-1000 bg-gradient-to-b from-black/40 via-[#05060A]/80 to-transparent">
        {/* Volumetric Studio Backlight Aura */}
        <div
          className="absolute w-72 h-72 rounded-full blur-3xl opacity-30 group-hover:opacity-60 transition-opacity duration-500 pointer-events-none"
          style={{
            background: isSovereign
              ? 'radial-gradient(circle, rgba(250,204,21,0.7) 0%, rgba(245,158,11,0.3) 45%, transparent 72%)'
              : isWhale
              ? 'radial-gradient(circle, rgba(20,241,149,0.55) 0%, rgba(59,130,246,0.3) 50%, transparent 72%)'
              : isFree
              ? 'radial-gradient(circle, rgba(204,255,0,0.55) 0%, rgba(16,185,129,0.3) 50%, transparent 72%)'
              : 'radial-gradient(circle, rgba(168,85,247,0.5) 0%, rgba(99,102,241,0.25) 50%, transparent 72%)',
          }}
        />

        {/* Top Left Tier Badge */}
        <div className="absolute top-3 left-3 z-30">
          <span
            className={`text-[10px] font-black tracking-wider uppercase px-2.5 py-1 rounded-full backdrop-blur-md shadow-lg flex items-center gap-1.5 border ${
              isSovereign
                ? 'bg-amber-950/80 border-amber-400/50 text-amber-200'
                : 'bg-black/75 border-white/15 text-white'
            }`}
          >
            {isSovereign && <Crown className="w-3 h-3 text-amber-300 fill-amber-300" />}
            {isWhale && <Gem className="w-3 h-3 text-[#14F195]" />}
            {isHighRoller && <Flame className="w-3 h-3 text-purple-400" />}
            {isFree && <Gift className="w-3 h-3 text-[#CCFF00]" />}
            {!isSovereign && !isWhale && !isHighRoller && !isFree && (
              <Sparkles className="w-3 h-3 text-[#CCFF00]" />
            )}
            <span>{pack.badge}</span>
          </span>
        </div>

        {/* Machined Titanium Corner Reticle Accents */}
        <span className="pointer-events-none absolute top-2 left-2 w-2.5 h-2.5 border-t border-l border-white/25 group-hover:border-[#CCFF00] transition-colors z-30" />
        <span className="pointer-events-none absolute top-2 right-2 w-2.5 h-2.5 border-t border-r border-white/25 group-hover:border-[#CCFF00] transition-colors z-30" />
        <span className="pointer-events-none absolute bottom-2 left-2 w-2.5 h-2.5 border-b border-l border-white/20 group-hover:border-[#14F195] transition-colors z-30" />
        <span className="pointer-events-none absolute bottom-2 right-2 w-2.5 h-2.5 border-b border-r border-white/20 group-hover:border-[#14F195] transition-colors z-30" />

        {/* Set Code Tag */}
        <div className="absolute top-3 right-3 z-30">
          <span className="text-[10px] font-mono font-bold text-slate-300 bg-[#05070D]/90 backdrop-blur-md px-2.5 py-0.5 rounded-md border border-white/15 tracking-wider">
            ARCHIVE // {pack.setNumber}
          </span>
        </div>

        {/* 3D Interactive Booster Pack with Zero-G Idle Levitation & Dynamic Foil Reflection */}
        <div
          onClick={() => {
            sound.playCardSlide();
            onExploreClick(pack);
          }}
          title={`Explore ${pack.name} contents & odds`}
          style={{
            animationDelay: `${(staggerIndex % 5) * -0.85}s`,
            transform: isHovered
              ? `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale3d(1.09, 1.09, 1.09)`
              : 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
          }}
          className={`relative z-20 w-56 h-76 flex items-center justify-center transition-transform duration-150 ease-out select-none cursor-pointer animate-pack-levitate ${
            isStudioJpg ? 'mix-blend-lighten' : ''
          }`}
        >
          <img
            src={packImgSrc}
            alt={pack.name}
            className={`w-full h-full object-contain drop-shadow-[0_24px_45px_rgba(0,0,0,0.95)] transition-all duration-300 ${
              isStudioJpg ? 'studio-render-blend rounded-2xl scale-105' : ''
            } group-hover:brightness-110`}
          />
          {/* Live Cursor-Tracked Prismatic Diffraction Layer */}
          <div
            className="absolute inset-4 rounded-xl pointer-events-none transition-opacity duration-200 mix-blend-color-dodge"
            style={{
              opacity: isHovered ? 0.55 : 0,
              background: `linear-gradient(${105 + tilt.y * 3}deg, transparent 20%, rgba(255,255,255,0.4) ${tilt.shineX}%, rgba(250,204,21,0.35) ${Math.min(
                95,
                tilt.shineX + 12
              )}%, rgba(20,241,149,0.3) ${Math.min(100, tilt.shineX + 24)}%, transparent 90%)`,
            }}
          />

          {/* Floating Hover Pill: Explore Pack & Music */}
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all duration-200 translate-y-2 group-hover:translate-y-0 z-30">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/90 border border-[#CCFF00]/60 text-[#CCFF00] text-[10px] font-black uppercase tracking-wider shadow-xl whitespace-nowrap">
              <Eye className="w-3 h-3" />
              <span>Explore Pack</span>
              <Music className="w-3 h-3 text-[#14F195]" />
            </span>
          </div>
        </div>

        {/* Glowing Pedestal Reflection Under Pack */}
        <div
          className={`absolute bottom-2 w-48 h-5 rounded-[100%] blur-md pointer-events-none ${
            isSovereign ? 'bg-amber-400/35' : isWhale ? 'bg-[#14F195]/25' : 'bg-[#CCFF00]/15'
          }`}
        />
      </div>

      {/* Pack Information Body */}
      <div className="relative z-20 p-5 flex-1 flex flex-col justify-between space-y-4">
        <div>
          <h3
            className={`text-base font-black transition-colors font-display uppercase tracking-tight ${
              isSovereign
                ? 'text-amber-100 group-hover:text-amber-300'
                : 'text-white group-hover:text-[#CCFF00]'
            }`}
          >
            {pack.name}
          </h3>
          <p className="text-xs text-slate-400 mt-1 leading-relaxed line-clamp-2">
            {pack.description}
          </p>
        </div>

        {/* Odds Profile Pill */}
        <div className="flex items-center justify-between text-[10px] font-black uppercase px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10">
          <span className="text-slate-300 flex items-center gap-1.5">
            <Zap className={`w-3.5 h-3.5 ${isSovereign ? 'text-amber-400' : 'text-[#CCFF00]'}`} />
            <span>
              {pack.oddsRating ||
                (isWhale ? 'Whale Tier Odds' : isHighRoller ? 'High Roller Odds' : 'Standard Odds')}
            </span>
          </span>
          {pack.sirRatePercent && (
            <span
              className={`font-mono font-black ${
                isSovereign ? 'text-amber-300' : 'text-[#CCFF00]'
              }`}
            >
              {pack.sirRatePercent}% HIT
            </span>
          )}
        </div>

        {/* Top Grails Inside + Explore Pack Action */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-wider pb-1">
            <span className="flex items-center gap-1.5 text-white">
              <Flame className={`w-3.5 h-3.5 ${isSovereign ? 'text-amber-400' : 'text-[#CCFF00]'}`} />
              Top Grails Inside
            </span>
            <button
              type="button"
              onClick={() => {
                sound.playCardSlide();
                onExploreClick(pack);
              }}
              className="flex items-center gap-1 text-[10px] font-mono font-bold text-[#14F195] hover:text-[#CCFF00] transition-colors cursor-pointer"
            >
              <Eye className="w-3 h-3" />
              <span>Explore Pack</span>
            </button>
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
                <span
                  className={`font-mono font-bold text-[11px] shrink-0 ${
                    isSovereign ? 'text-amber-300' : 'text-[#CCFF00]'
                  }`}
                >
                  $
                  {grail.marketValueUsd.toLocaleString('en-US', {
                    maximumFractionDigits: grail.marketValueUsd >= 1000 ? 0 : 2,
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Pricing (USD + Live SOL + Coins) & Rip Controls */}
        <div className="space-y-3 pt-3 border-t border-white/10">
          <div className="flex items-center justify-between text-xs font-bold px-1">
            <span className="text-slate-400 uppercase text-[11px] tracking-wider">Pack Price</span>
            {isFree ? (
              <span className="text-[#CCFF00] font-mono font-black text-sm uppercase tracking-wide flex items-center gap-1">
                <Gift className="w-3.5 h-3.5" /> 100% FREE ($7.45)
              </span>
            ) : (
              <div className="text-right">
                <div className="flex items-center justify-end gap-1.5 font-mono font-black text-base text-white">
                  <span className={isSovereign ? 'text-amber-300' : 'text-[#CCFF00]'}>
                    $
                    {packUsd.toLocaleString('en-US', {
                      minimumFractionDigits: packUsd >= 100 ? 0 : 2,
                      maximumFractionDigits: packUsd >= 100 ? 0 : 2,
                    })}
                  </span>
                  <span className="text-[11px] font-mono text-[#14F195] bg-[#14F195]/10 border border-[#14F195]/30 px-1.5 py-0.5 rounded-md">
                    ≈ {formatSolAmount(packUsd, solPriceUsd)} SOL
                  </span>
                </div>
                <span className="text-[10px] font-mono text-slate-500 block">
                  {pack.costCoins.toLocaleString()} PokéCoins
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
              <button
                onClick={() => onRipClick(pack, 1)}
                className={`col-span-2 flex items-center justify-center gap-1.5 py-3 px-2 rounded-xl font-black text-xs uppercase tracking-wider cursor-pointer ${
                  isSovereign
                    ? 'sovereign-btn-gold'
                    : canAfford
                    ? 'lastpack-btn-lime'
                    : 'btn-machined-glass text-white'
                }`}
              >
                {isSovereign ? (
                  <Crown className="w-3.5 h-3.5 fill-current shrink-0" />
                ) : (
                  <Zap className="w-3.5 h-3.5 fill-current shrink-0" />
                )}
                <span>{canAfford ? 'Rip 1x' : 'Fund SOL'}</span>
              </button>

              <button
                onClick={() => onRipClick(pack, 3)}
                title={`Rip 3 packs (${(pack.costCoins * 3).toLocaleString()} Coins)`}
                className={`flex items-center justify-center gap-0.5 py-3 px-1 rounded-xl font-black text-xs cursor-pointer ${
                  coins >= pack.costCoins * 3
                    ? 'btn-machined-glass text-white'
                    : 'btn-machined-glass opacity-55 text-slate-400'
                }`}
              >
                <span>3x</span>
              </button>

              <button
                onClick={() => onRipClick(pack, 5)}
                title={`Rip 5 packs (${(pack.costCoins * 5).toLocaleString()} Coins)`}
                className={`flex items-center justify-center gap-0.5 py-3 px-1 rounded-xl font-black text-xs cursor-pointer ${
                  coins >= pack.costCoins * 5
                    ? 'btn-machined-glass text-white'
                    : 'btn-machined-glass opacity-55 text-slate-400'
                }`}
              >
                <span>5x</span>
              </button>

              <button
                onClick={() => onRipClick(pack, 10)}
                title={`Rip 10 packs Case Break (${(pack.costCoins * 10).toLocaleString()} Coins)`}
                className={`flex items-center justify-center gap-0.5 py-3 px-1 rounded-xl font-black text-xs cursor-pointer ${
                  coins >= pack.costCoins * 10
                    ? 'btn-machined-glass text-[#CCFF00]'
                    : 'btn-machined-glass opacity-55 text-slate-400'
                }`}
              >
                <span>10x</span>
                <Crown className="w-3 h-3 text-amber-400" />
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
  const { priceUsd: solPriceUsd } = useLiveSolPrice();
  const [selectedFilter, setSelectedFilter] = useState<string>('all');
  const [liveFilter, setLiveFilter] = useState<'live' | '24h' | '7d'>('live');
  const [liveDrops, setLiveDrops] = useState<LiveDrop[]>(() => INITIAL_LIVE_DROPS);
  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  const [onlineUsers, setOnlineUsers] = useState<number>(2847);
  const [packsRippedToday, setPacksRippedToday] = useState<number>(18492);
  const [volume24hUsd, setVolume24hUsd] = useState<number>(14820000);
  const [latestHitFlashKey, setLatestHitFlashKey] = useState<number>(0);
  const [showPackToast, setShowPackToast] = useState<boolean>(true);
  const [isHowItWorksOpen, setIsHowItWorksOpen] = useState<boolean>(false);
  const [exploringPack, setExploringPack] = useState<BoosterPack | null>(null);

  // Live relative clock tick (updates "JUST NOW" -> "3s ago" -> "12s ago" every second)
  useEffect(() => {
    const clock = window.setInterval(() => {
      setNowTick(Date.now());
    }, 1000);
    return () => window.clearInterval(clock);
  }, []);

  // Organic real-time incoming high-value pulls stream & live community activity counters
  useEffect(() => {
    let timerId: number;
    let active = true;

    const scheduleNextPull = () => {
      const delayMs = 2600 + Math.floor(Math.random() * 1900); // Natural 2.6s - 4.5s cadence
      timerId = window.setTimeout(() => {
        if (!active) return;

        const nextDrop = generateLivePullDrop(0);
        setLiveDrops((prev) => {
          const aged = prev.slice(0, 25).map((item) =>
            item.isNew ? { ...item, isNew: false } : item
          );
          return [nextDrop, ...aged];
        });
        setLatestHitFlashKey((k) => k + 1);
        setPacksRippedToday((n) => n + 1 + Math.floor(Math.random() * 4));
        setVolume24hUsd((v) => v + Math.min(nextDrop.marketPriceUsd, 250000));
        setOnlineUsers((u) => {
          const delta = Math.floor(Math.random() * 23) - 10; // lively ± fluctuation
          return Math.max(2690, Math.min(3240, u + delta));
        });

        scheduleNextPull();
      }, delayMs);
    };

    scheduleNextPull();
    return () => {
      active = false;
      window.clearTimeout(timerId);
    };
  }, []);

  const formatDropAge = (drop: LiveDrop): string => {
    if (!drop.pulledAt || liveFilter !== 'live') return drop.timeAgo.toUpperCase();
    const diffSec = Math.max(0, Math.floor((nowTick - drop.pulledAt) / 1000));
    if (diffSec <= 3) return 'JUST NOW';
    if (diffSec < 60) return `${diffSec}S AGO`;
    return `${Math.floor(diffSec / 60)}M AGO`;
  };

  const displayedDrops =
    liveFilter === 'live' ? liveDrops : liveFilter === '24h' ? TOP_24H_DROPS : TOP_7D_DROPS;
  const latestLiveDrop = liveDrops[0];

  // Interactive 3D tilt for the monumental $750,000 Sovereign Spotlight Pack
  const [vaultTilt, setVaultTilt] = useState<{ x: number; y: number; sx: number; sy: number }>({
    x: 0,
    y: 0,
    sx: 50,
    sy: 50,
  });
  const [vaultHover, setVaultHover] = useState(false);
  const vaultPackRef = useRef<HTMLDivElement>(null);

  const packsRef = useRef<HTMLDivElement>(null);
  const sovereignPack =
    BOOSTER_PACKS.find((p) => p.id === 'sovereign-750k-pack') || BOOSTER_PACKS[0];

  const scrollToPacks = () => {
    sound.playCardFlip();
    if (packsRef.current) {
      packsRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleVaultMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!vaultPackRef.current) return;
    const rect = vaultPackRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setVaultTilt({
      x: ((y - rect.height / 2) / (rect.height / 2)) * -14,
      y: ((x - rect.width / 2) / (rect.width / 2)) * 14,
      sx: (x / rect.width) * 100,
      sy: (y / rect.height) * 100,
    });
  };

  const filteredPacks = BOOSTER_PACKS.filter((p) => {
    const isFree = p.id === 'welcome-starter-booster' || p.costCoins === 0;
    if (isFree && currentUser?.hasClaimedFreePack) {
      return false;
    }

    if (selectedFilter === 'all') return true;
    if (selectedFilter === 'sovereign') return p.tier === 'sovereign' || p.costCoins >= 100000000;
    if (selectedFilter === 'whale')
      return p.tier === 'whale' || (p.costCoins >= 2500000 && p.costCoins < 100000000);
    if (selectedFilter === 'high_roller')
      return p.tier === 'high_roller' || (p.costCoins >= 100000 && p.costCoins < 2500000);
    if (selectedFilter === 'standard') return p.costCoins < 100000 && p.costCoins > 0;
    if (selectedFilter === 'welcome') return isFree;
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
    <div className="space-y-10 pb-24">
      <div className="max-w-7xl mx-auto px-4 md:px-8 space-y-10 pt-5">
        {/* ====================================================================
            ENTERPRISE COMMAND DECK HERO — "HOME OF THE $750,000 PACK"
           ==================================================================== */}
        <section
          aria-label="PokéMint Sovereign Command Deck"
          className="enterprise-command-deck border-beam-gold rounded-3xl p-6 sm:p-10 lg:p-12 overflow-hidden"
        >
          {/* Precision Blueprint Grid & Optical HUD Scanline */}
          <div className="absolute inset-0 enterprise-grid-overlay pointer-events-none" />
          <div className="enterprise-scanline" />

          {/* Machined Titanium Corner Reticles */}
          <span className="pointer-events-none absolute top-3.5 left-3.5 w-4 h-4 border-t-2 border-l-2 border-amber-400/70 z-20" />
          <span className="pointer-events-none absolute top-3.5 right-3.5 w-4 h-4 border-t-2 border-r-2 border-amber-400/70 z-20" />
          <span className="pointer-events-none absolute bottom-3.5 left-3.5 w-4 h-4 border-b-2 border-l-2 border-[#14F195]/60 z-20" />
          <span className="pointer-events-none absolute bottom-3.5 right-3.5 w-4 h-4 border-b-2 border-r-2 border-[#14F195]/60 z-20" />

          {/* Top Edge Metallic Specular Rim */}
          <div className="absolute top-0 inset-x-12 h-px bg-gradient-to-r from-transparent via-amber-300/70 to-transparent pointer-events-none" />

          {/* Top Institutional Telemetry Bar */}
          <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 pb-6 mb-7 border-b border-white/[0.08] text-[10px] font-mono uppercase tracking-widest text-slate-400">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-amber-500/15 border border-amber-400/45 text-amber-200 font-black">
                <Crown className="w-3 h-3 text-amber-300 fill-amber-300" />
                <span>SYS.VAULT // TIER-1 SOVEREIGN</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#071312] border border-[#14F195]/40 text-[#14F195] font-bold">
                <span className="w-1.5 h-1.5 rounded-full bg-[#14F195] animate-pulse" />
                <span>SOLANA MAINNET RPC: VERIFIED</span>
              </span>
              <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/[0.04] border border-white/10 text-slate-300 font-bold">
                <Lock className="w-3 h-3 text-[#CCFF00]" />
                <span>256-BIT CLOUD CUSTODY</span>
              </span>
            </div>
            <div className="flex items-center gap-3 font-bold">
              <button
                type="button"
                onClick={onOpenCoinStore}
                className="inline-flex items-center gap-1.5 text-[#14F195] hover:underline cursor-pointer"
              >
                <SolanaMark className="w-3 h-3" />
                <span>ORACLE: ${solPriceUsd.toFixed(2)} USD</span>
              </button>
              <span className="text-slate-700">|</span>
              <span className="text-emerald-300 tabular-nums">{onlineUsers.toLocaleString()} ACTIVE TERMINALS</span>
            </div>
          </div>

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            {/* Left Column: Sovereign Copy, Telemetry Readouts & CTAs */}
            <div className="lg:col-span-6 space-y-6">
              <div className="space-y-2.5">
                <span className="inline-flex items-center gap-2 text-[11px] font-mono font-black uppercase tracking-[0.26em] text-[#CCFF00]">
                  <Cpu className="w-3.5 h-3.5 text-[#CCFF00]" />
                  <span>INSTITUTIONAL DIGITAL TCG MYSTERY VAULT</span>
                </span>
                <h1 className="text-5xl sm:text-6xl xl:text-[4.25rem] font-black uppercase tracking-tight text-white leading-[0.97] font-display">
                  HOME OF THE <br />
                  <span className="gold-metallic-text">$750,000 PACK</span>
                </h1>
              </div>

              <p className="text-sm md:text-base text-slate-300 leading-relaxed max-w-xl font-medium">
                Engineered for serious Pokémon TCG collectors and Solana whales. Rip 18 precision-curated
                tiers from <strong className="text-white">$15 classics</strong> up to the monumental{' '}
                <strong className="text-amber-300">$750,000 Sovereign Vault Pack</strong> featuring
                authenticated grail allocations up to <strong className="text-[#CCFF00]">$5,275,000</strong>,
                published tier probabilities, and instant 100% fair-market PokéCoin liquidity.
              </p>

              {/* Machined Telemetry Metric Grid */}
              <div className="grid grid-cols-3 gap-2.5 sm:gap-3 pt-1 max-w-xl">
                <div className="tactical-bezel rounded-xl p-3 border-t-2 border-t-amber-400/70">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-400 block">
                    CROWN TIER
                  </span>
                  <span className="text-sm sm:text-base font-black font-mono text-amber-300 tabular-nums mt-0.5 block whitespace-nowrap">
                    $750,000
                  </span>
                </div>
                <div className="tactical-bezel rounded-xl p-3 border-t-2 border-t-[#14F195]/70">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-400 block">
                    SOL SETTLEMENT
                  </span>
                  <span className="text-sm sm:text-base font-black font-mono text-[#14F195] tabular-nums mt-0.5 block whitespace-nowrap">
                    {formatSolAmount(750000, solPriceUsd)} SOL
                  </span>
                </div>
                <div className="tactical-bezel rounded-xl p-3 border-t-2 border-t-[#CCFF00]/70">
                  <span className="text-[9px] font-mono font-bold uppercase tracking-widest text-slate-400 block">
                    PEAK ALLOCATION
                  </span>
                  <span className="text-sm sm:text-base font-black font-mono text-[#CCFF00] tabular-nums mt-0.5 block whitespace-nowrap">
                    $5.275M
                  </span>
                </div>
              </div>

              {/* Primary Command CTAs — Single Razor-Sharp Row on Desktop */}
              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-2.5 pt-1">
                <button
                  onClick={() => handleRipClick(sovereignPack, 1)}
                  className="sovereign-btn-gold px-4 xl:px-5 py-3.5 rounded-xl flex items-center gap-1.5 text-[11px] xl:text-xs uppercase tracking-wider cursor-pointer whitespace-nowrap"
                >
                  <Crown className="w-3.5 h-3.5 fill-current shrink-0" />
                  <span>RIP THE $750,000 PACK</span>
                </button>

                <button
                  onClick={scrollToPacks}
                  className="lastpack-btn-lime px-4 xl:px-5 py-3.5 rounded-xl flex items-center gap-1.5 text-[11px] xl:text-xs font-black uppercase tracking-wider cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5 shrink-0" />
                  <span>ALL 18 PACKS ($15+)</span>
                </button>

                <button
                  onClick={() => setIsHowItWorksOpen(true)}
                  className="lastpack-btn-secondary px-3.5 xl:px-4 py-3.5 rounded-xl flex items-center gap-1.5 text-[11px] xl:text-xs font-black uppercase tracking-wider cursor-pointer whitespace-nowrap"
                >
                  <span>PROTOCOL BRIEF</span>
                </button>
              </div>
            </div>

            {/* Right Column: Bespoke 8K Titanium Sovereign Vault Pedestal Showcase */}
            <div className="lg:col-span-6 flex items-center justify-center relative">
              <div
                onClick={() => {
                  sound.playCardSlide();
                  setExploringPack(sovereignPack);
                }}
                title="Click to inspect the $750,000 Sovereign Vault Pack pool & odds"
                className="relative w-full max-w-2xl group cursor-pointer rounded-2xl overflow-hidden border border-amber-400/35 bg-[#020306] shadow-[0_30px_80px_rgba(0,0,0,0.95)]"
              >
                <span className="pointer-events-none absolute top-2.5 left-2.5 w-3 h-3 border-t border-l border-amber-300/80 z-20" />
                <span className="pointer-events-none absolute top-2.5 right-2.5 w-3 h-3 border-t border-r border-amber-300/80 z-20" />
                <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-3 py-0.5 rounded bg-black/85 border border-amber-400/40 text-[9px] font-mono font-bold uppercase tracking-widest text-amber-200 whitespace-nowrap">
                  SOVEREIGN CONTAINMENT PEDESTAL // CLICK TO INSPECT ODDS
                </div>
                <img
                  src="/packs/enterprise-hero-showcase.jpg"
                  alt="PokéMint Enterprise Titanium Vault Pedestal — $250K Black Label, $750,000 Sovereign Vault, and $100K Apex Booster Packs"
                  className="relative z-10 w-full h-auto object-cover group-hover:scale-[1.03] transition-transform duration-700 select-none"
                />
                {/* Bottom Machined Verification Strip */}
                <div className="relative z-20 bg-[#06080F]/95 border-t border-white/10 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[10px] font-mono">
                  <span className="inline-flex items-center gap-1.5 text-[#14F195] font-bold">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#14F195]" />
                    <span>ON-CHAIN SOL SETTLEMENT</span>
                  </span>
                  <span className="text-amber-200 font-bold">100% INSTANT FAIR-MARKET LIQUIDITY</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ====================================================================
            DEDICATED MUSEUM SHOWCASE: "THE $750,000 SOVEREIGN VAULT PACK"
           ==================================================================== */}
        <div className="sovereign-vault-stage border-beam-gold rounded-[2rem] p-6 sm:p-8 lg:p-10 overflow-hidden group">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            {/* Left: Interactive 3D Giant $750,000 Sovereign Pack + Dual Concentric Orbital HUD Rings */}
            <div className="lg:col-span-5 flex flex-col items-center justify-center relative">
              {/* Slow Rotating Conic Golden Aura */}
              <div className="absolute w-80 h-80 rounded-full bg-gradient-to-tr from-amber-500/25 via-yellow-200/10 to-emerald-400/15 blur-3xl animate-slow-spin pointer-events-none" />

              {/* Dual Concentric Rotating Orbital Telemetry Rings */}
              <svg
                viewBox="0 0 360 360"
                className="pointer-events-none absolute w-80 h-80 sm:w-88 sm:h-88 opacity-45 orbital-hud-ring"
                fill="none"
              >
                <circle
                  cx="180"
                  cy="180"
                  r="168"
                  stroke="#FACC15"
                  strokeOpacity="0.32"
                  strokeWidth="1"
                  strokeDasharray="6 10"
                />
                <circle cx="180" cy="12" r="3" fill="#FACC15" />
                <circle cx="180" cy="348" r="3" fill="#14F195" />
              </svg>
              <svg
                viewBox="0 0 300 300"
                className="pointer-events-none absolute w-64 h-64 sm:w-72 sm:h-72 opacity-40 orbital-hud-ring-reverse"
                fill="none"
              >
                <circle
                  cx="150"
                  cy="150"
                  r="138"
                  stroke="#14F195"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                  strokeDasharray="24 14 4 14"
                />
              </svg>

              <div
                ref={vaultPackRef}
                onMouseMove={handleVaultMouseMove}
                onMouseEnter={() => setVaultHover(true)}
                onMouseLeave={() => {
                  setVaultHover(false);
                  setVaultTilt({ x: 0, y: 0, sx: 50, sy: 50 });
                }}
                onClick={() => {
                  sound.playCardSlide();
                  setExploringPack(sovereignPack);
                }}
                title="Click to explore the $750,000 Sovereign Vault Pack & odds"
                className="relative z-10 w-64 sm:w-72 h-92 flex items-center justify-center cursor-pointer transition-transform duration-150 ease-out select-none animate-pack-levitate mix-blend-lighten"
                style={{
                  transform: vaultHover
                    ? `perspective(1200px) rotateX(${vaultTilt.x}deg) rotateY(${vaultTilt.y}deg) scale3d(1.06, 1.06, 1.06)`
                    : 'perspective(1200px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
                }}
              >
                <img
                  src="/packs/pack-750k-sovereign.jpg"
                  alt="The $750,000 Sovereign Vault Pack"
                  className="w-full h-full object-contain studio-render-blend rounded-2xl drop-shadow-[0_30px_60px_rgba(245,158,11,0.35)]"
                />
                <div
                  className="absolute inset-4 rounded-2xl pointer-events-none transition-opacity duration-200 mix-blend-color-dodge"
                  style={{
                    opacity: vaultHover ? 0.65 : 0.15,
                    background: `linear-gradient(${115 + vaultTilt.y * 3}deg, transparent 20%, rgba(255,255,255,0.45) ${vaultTilt.sx}%, rgba(250,204,21,0.4) ${Math.min(
                      96,
                      vaultTilt.sx + 15
                    )}%, transparent 88%)`,
                  }}
                />
              </div>

              <div className="w-56 h-5 rounded-[100%] bg-amber-400/35 blur-md -mt-2 pointer-events-none" />
            </div>

            {/* Right: Museum Grails Inside & Direct SOL Rip Controls */}
            <div className="lg:col-span-7 space-y-6">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest bg-gradient-to-r from-amber-500 to-yellow-300 text-black shadow-md flex items-center gap-1.5">
                    <Crown className="w-3.5 h-3.5 fill-current" />
                    FLAGSHIP CROWN JEWEL
                  </span>
                  <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase bg-white/[0.06] text-amber-200 border border-amber-400/30">
                    98% SOVEREIGN GRAIL ODDS
                  </span>
                  <span className="px-3 py-1 rounded-full text-[10px] font-mono font-bold uppercase bg-[#14F195]/15 text-[#14F195] border border-[#14F195]/30">
                    ≈ {formatSolAmount(750000, solPriceUsd)} SOL LIVE
                  </span>
                </div>

                <h2 className="text-3xl sm:text-4xl font-black uppercase tracking-tight text-white font-display">
                  THE <span className="gold-metallic-text">$750,000</span> SOVEREIGN VAULT PACK
                </h2>
                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed max-w-2xl">
                  Built for the world’s biggest collectors and Solana whales. Every rip pulls 5
                  authenticated vault-tier cards featuring Pop 1 Japanese CoroCoro trophies,
                  Black-Label 1st Edition Shadowless icons, and up to{' '}
                  <strong className="text-amber-300">$5,275,000.00</strong> peak market valuation.
                </p>
              </div>

              {/* 4-Card Visual Museum Grail Shelf */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {[
                  {
                    name: 'Pikachu Illustrator PSA 10',
                    price: '$5,275,000',
                    img: 'https://images.pokemontcg.io/basep/1.png',
                    tag: 'POP 1 APEX',
                  },
                  {
                    name: '1997 Trophy Pikachu #1',
                    price: '$1,500,000',
                    img: 'https://images.pokemontcg.io/basep/24.png',
                    tag: 'GOLD TROPHY',
                  },
                  {
                    name: '1st Ed Shadowless Charizard',
                    price: '$950,000',
                    img: 'https://images.pokemontcg.io/base1/4.png',
                    tag: 'BGS 10 BLACK',
                  },
                  {
                    name: 'Kangaskhan Family Trophy',
                    price: '$650,000',
                    img: 'https://images.pokemontcg.io/basep/28.png',
                    tag: '1998 PROMO',
                  },
                ].map((grail) => (
                  <div
                    key={grail.name}
                    className="group/card relative rounded-2xl bg-black/70 border border-amber-400/25 hover:border-amber-300 p-2.5 transition-all hover:-translate-y-1 shadow-xl"
                  >
                    <div className="relative aspect-[2.5/3.5] rounded-xl overflow-hidden bg-slate-950 mb-2">
                      <img
                        src={grail.img}
                        alt={grail.name}
                        className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
                        referrerPolicy="no-referrer"
                      />
                      <div className="holographic-specular opacity-0 group-hover/card:opacity-80 transition-opacity" />
                      <span className="absolute top-1.5 left-1.5 text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-black/85 text-amber-300 border border-amber-400/40">
                        {grail.tag}
                      </span>
                    </div>
                    <div className="text-[10px] font-bold text-slate-200 truncate">
                      {grail.name}
                    </div>
                    <div className="text-xs font-mono font-black text-amber-300">{grail.price}</div>
                  </div>
                ))}
              </div>

              {/* Direct Sovereign Rip, Explore & SOL Funding Bar */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
                <button
                  onClick={() => handleRipClick(sovereignPack, 1)}
                  className="sovereign-btn-gold flex-1 py-4 px-5 rounded-xl text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2.5 cursor-pointer"
                >
                  <Crown className="w-4 h-4 fill-current" />
                  <span>RIP $750,000 PACK ({formatSolAmount(750000, solPriceUsd)} SOL)</span>
                </button>

                <button
                  onClick={() => {
                    sound.playCardSlide();
                    setExploringPack(sovereignPack);
                  }}
                  className="btn-machined-glass px-4 py-4 rounded-xl text-amber-200 text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  <Eye className="w-4 h-4 text-amber-300" />
                  <span>EXPLORE PACK</span>
                  <Music className="w-3.5 h-3.5 text-[#CCFF00]" />
                </button>

                <button
                  onClick={onOpenCoinStore}
                  className="btn-sol-emerald px-4 py-4 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer shrink-0"
                >
                  <Wallet className="w-4 h-4" />
                  <span>FUND SOL</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ====================================================================
            DUAL FEATURED TOKEN BANNERS: JUPITER & MOONSHOOT
           ==================================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Banner 1: POKEY Coin Now Live on Jupiter */}
          <div className="relative rounded-3xl overflow-hidden border-beam-emerald p-5 sm:p-6 shadow-2xl group transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between">
            <div className="absolute -top-20 -right-20 w-56 h-56 bg-[#CCFF00]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex items-start gap-4 sm:gap-5 mb-5">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-2xl overflow-hidden border-2 border-[#CCFF00]/50 shadow-[0_0_24px_rgba(204,255,0,0.3)] group-hover:scale-105 transition-transform duration-300">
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
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#CCFF00] opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-[#CCFF00]" />
                  </span>
                  <span className="text-[10px] font-mono font-black uppercase text-[#CCFF00] tracking-wider bg-[#CCFF00]/15 border border-[#CCFF00]/30 px-2 py-0.5 rounded-md">
                    SOLANA DEX // VERIFIED
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black uppercase tracking-tight text-white font-display">
                  Now Live on{' '}
                  <span className="text-[#CCFF00] drop-shadow-[0_0_10px_rgba(204,255,0,0.5)]">
                    Jupiter
                  </span>
                </h3>
                <p className="text-xs text-slate-300 line-clamp-2 font-medium">
                  POKEY Coin is officially live and trading on Jupiter! Swap tokens and power your
                  pack rips on Solana.
                </p>
              </div>
            </div>
            <div className="relative z-10 flex items-center justify-between pt-3 border-t border-white/10">
              <span className="text-[11px] font-mono font-bold text-[#14F195]">
                SOL ${solPriceUsd.toFixed(2)} · Deep Solana Liquidity
              </span>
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

          {/* Banner 2: POKEYmint.com Coin on MoonShoot — Bespoke 8K 3D Gold Orbital Medallion */}
          <div className="relative rounded-3xl overflow-hidden border-beam-gold p-5 sm:p-6 shadow-2xl group transition-transform duration-300 hover:-translate-y-1 flex flex-col justify-between">
            <div className="absolute -top-20 -right-20 w-56 h-56 bg-amber-500/12 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 flex items-start gap-4 sm:gap-5 mb-5">
              <div className="relative w-20 h-20 sm:w-24 sm:h-24 shrink-0 rounded-2xl overflow-hidden border-2 border-amber-400/60 shadow-[0_0_28px_rgba(245,158,11,0.35)] group-hover:scale-105 transition-transform duration-300 select-none">
                <img
                  src="/pokey-coin-moonshot.jpg"
                  alt="POKEY Coin Orbital Medallion on MoonShoot"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-transparent pointer-events-none" />
              </div>
              <div className="space-y-1.5 flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="flex h-2 w-2 relative shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400" />
                  </span>
                  <span className="text-[10px] font-mono font-black uppercase text-amber-300 tracking-wider bg-amber-950/70 border border-amber-400/35 px-2 py-0.5 rounded-md">
                    OFFICIAL LISTING // LIVE
                  </span>
                </div>
                <h3 className="text-lg sm:text-xl font-black uppercase tracking-tight text-white font-display">
                  Listed on{' '}
                  <span className="text-amber-300 drop-shadow-[0_0_10px_rgba(245,158,11,0.5)]">
                    MoonShoot
                  </span>
                </h3>
                <p className="text-xs text-slate-300 line-clamp-2 font-medium">
                  POKEYmint.com Coin is officially trading on MoonShoot! Jump in early and join the
                  moon mission.
                </p>
              </div>
            </div>
            <div className="relative z-10 flex items-center justify-between pt-3 border-t border-white/10">
              <span className="text-[11px] font-bold text-slate-400">Official Token Launch</span>
              <a
                href={MOONSHOOT_BUY_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="sovereign-btn-gold px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-1.5 cursor-pointer"
              >
                <span>BUY ON MOONSHOOT</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>
        </div>

        {/* ====================================================================
            REAL-TIME HIGH-VALUE LIVE PULLS FEED & COMMUNITY TELEMETRY
           ==================================================================== */}
        <div className="obsidian-panel border-beam-emerald rounded-[2rem] p-5 sm:p-6 space-y-4 relative overflow-hidden">
          {/* Subtle Top Ambient Line */}
          <div className="absolute top-0 inset-x-10 h-px bg-gradient-to-r from-transparent via-[#14F195]/50 to-transparent pointer-events-none" />

          {/* Row 1: Title, Live Community Counters & Filter Tabs */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* Live Feed Heading */}
              <div className="flex items-center gap-2.5 text-sm sm:text-base font-black uppercase tracking-wider text-white font-display">
                <span className="w-2.5 h-2.5 rounded-full bg-[#14F195] shadow-[0_0_14px_#14F195] lp-live-dot" />
                <span>LIVE PULLS FEED</span>
                <span className="text-[10px] font-mono font-black px-2 py-0.5 rounded-full bg-[#14F195]/15 border border-[#14F195]/40 text-[#14F195]">
                  STREAMING
                </span>
                <span className="hidden sm:inline-flex text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-white/[0.06] border border-white/10 text-slate-300">
                  {LIVE_PULL_TOTAL_CARDS}+ CARDS
                </span>
              </div>

              <div className="hidden sm:block h-4 w-px bg-white/10" />

              {/* Bustling Online Trainers Avatar Stack + Live Counter */}
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/60 border border-white/10">
                <div className="flex -space-x-1.5">
                  {[
                    { init: 'S', bg: 'from-amber-400 to-orange-500 text-black' },
                    { init: 'V', bg: 'from-[#14F195] to-cyan-400 text-black' },
                    { init: 'K', bg: 'from-purple-500 to-pink-500 text-white' },
                    { init: 'Z', bg: 'from-[#CCFF00] to-emerald-400 text-black' },
                  ].map((av, i) => (
                    <span
                      key={i}
                      className={`w-5 h-5 rounded-full bg-gradient-to-br ${av.bg} text-[9px] font-black flex items-center justify-center ring-2 ring-[#07080D]`}
                    >
                      {av.init}
                    </span>
                  ))}
                </div>
                <Users className="w-3.5 h-3.5 text-[#14F195] ml-0.5" />
                <span className="text-[11px] font-mono font-black text-white tabular-nums">
                  {onlineUsers.toLocaleString()}
                </span>
                <span className="text-[10px] font-bold uppercase text-slate-400 hidden sm:inline">
                  Ripping Live
                </span>
              </div>

              {/* Packs Ripped Today Live Counter */}
              <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-black/50 border border-white/10 text-[11px] font-mono">
                <Activity className="w-3.5 h-3.5 text-[#CCFF00]" />
                <span className="text-slate-400 font-sans text-[10px] font-bold uppercase">
                  Today:
                </span>
                <span className="text-[#CCFF00] font-black tabular-nums">
                  {packsRippedToday.toLocaleString()}
                </span>
                <span className="text-slate-500 text-[10px]">packs</span>
              </div>

              {/* 24H Pull Volume Live Counter */}
              <div className="hidden xl:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/10 border border-amber-400/30 text-[11px] font-mono">
                <Crown className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                <span className="text-amber-200 font-black tabular-nums">
                  ${(volume24hUsd / 1000000).toFixed(2)}M+
                </span>
                <span className="text-amber-300/70 text-[10px] font-sans font-bold uppercase">
                  24H Pulls
                </span>
              </div>
            </div>

            {/* Functional Filter Switcher */}
            <div className="flex items-center gap-1.5 bg-black/65 border border-white/10 p-1 rounded-xl text-xs font-bold uppercase self-start lg:self-auto">
              {(['live', '24h', '7d'] as const).map((mode) => (
                <button
                  key={mode}
                  onClick={() => {
                    sound.playCardFlip();
                    setLiveFilter(mode);
                  }}
                  className={`px-3.5 py-1.5 rounded-lg text-[11px] font-black transition-all cursor-pointer flex items-center gap-1.5 ${
                    liveFilter === mode
                      ? 'bg-[#CCFF00] text-black shadow-md shadow-[#CCFF00]/20'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {mode === 'live' && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        liveFilter === 'live' ? 'bg-black animate-pulse' : 'bg-[#14F195]'
                      }`}
                    />
                  )}
                  <span>{mode === 'live' ? 'LIVE' : mode === '24h' ? 'TOP 24H' : 'TOP 7D'}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Row 2: Live Breaking Hit Ticker Strip (Pulses on Every Incoming Pull!) */}
          {latestLiveDrop && (
            <div
              key={latestHitFlashKey}
              onClick={() => {
                sound.playCardFlip();
                if (onInspectCard) onInspectCard(latestLiveDrop.cardId || latestLiveDrop.id);
              }}
              className="animate-breaking-hit flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-amber-500/12 via-black/75 to-[#14F195]/10 border border-amber-400/35 hover:border-amber-300 transition-all cursor-pointer group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={latestLiveDrop.cardImage}
                  alt={latestLiveDrop.cardName}
                  className="w-8 h-11 rounded-md object-cover border border-amber-400/60 shadow shrink-0"
                  referrerPolicy="no-referrer"
                />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="px-2 py-0.5 rounded-full bg-amber-400 text-black text-[9px] font-black uppercase tracking-wider shrink-0">
                      ⚡ JUST PULLED
                    </span>
                    <span className="font-mono font-black text-[#CCFF00]">
                      @{latestLiveDrop.trainer}
                    </span>
                    <span className="text-slate-400">hit</span>
                    <span className="font-black text-white truncate max-w-[220px] sm:max-w-[300px]">
                      {latestLiveDrop.cardName}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[10px] text-slate-400 font-mono mt-0.5">
                    <span>From {latestLiveDrop.packName || latestLiveDrop.setCode}</span>
                    <span>•</span>
                    <span className="text-[#14F195] font-bold">
                      {formatDropAge(latestLiveDrop)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3 shrink-0 ml-auto">
                <div className="text-right font-mono">
                  <span className="text-sm sm:text-base font-black text-amber-300 block leading-tight">
                    $
                    {latestLiveDrop.marketPriceUsd.toLocaleString('en-US', {
                      maximumFractionDigits: latestLiveDrop.marketPriceUsd >= 1000 ? 0 : 2,
                    })}
                  </span>
                  <span className="text-[10px] text-[#14F195] font-bold block">
                    ≈ {formatSolAmount(latestLiveDrop.marketPriceUsd, solPriceUsd)} SOL
                  </span>
                </div>
                <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-black uppercase px-2.5 py-1.5 rounded-lg bg-white/[0.06] group-hover:bg-[#CCFF00] group-hover:text-black text-slate-200 border border-white/10 transition-colors">
                  <Eye className="w-3 h-3" />
                  <span>Inspect</span>
                </span>
              </div>
            </div>
          )}

          {/* Row 3: Continuously Streaming High-Value Pull Cards */}
          <div className="flex items-center gap-4 overflow-x-auto no-scrollbar scroll-smooth py-2">
            {displayedDrops.map((drop, index) => {
              const isSovereignHit = drop.marketPriceUsd >= 40000;
              const isWhaleHit = !isSovereignHit && drop.marketPriceUsd >= 1500;
              const isHighRollerHit =
                !isSovereignHit && !isWhaleHit && drop.marketPriceUsd >= 400;
              const ageLabel = formatDropAge(drop);
              const isJustNow = ageLabel === 'JUST NOW';

              return (
                <div
                  key={drop.id}
                  onClick={() => {
                    sound.playCardFlip();
                    if (onInspectCard) onInspectCard(drop.cardId || drop.id);
                  }}
                  className={`w-44 sm:w-48 md:w-52 shrink-0 flex flex-col group cursor-pointer select-none transition-transform duration-300 hover:-translate-y-1.5 ${
                    drop.isNew && liveFilter === 'live' ? 'animate-live-drop-enter' : ''
                  }`}
                >
                  <div
                    className={`relative aspect-[2.5/3.5] rounded-2xl overflow-hidden shadow-2xl border-2 transition-all duration-300 bg-[#07080D] ${
                      isSovereignHit
                        ? 'border-amber-400/80 shadow-[0_0_32px_rgba(245,158,11,0.32)] group-hover:border-amber-300'
                        : isWhaleHit
                        ? 'border-[#14F195]/60 shadow-[0_0_24px_rgba(20,241,149,0.22)] group-hover:border-[#14F195]'
                        : 'border-[#CCFF00]/45 shadow-[0_0_20px_rgba(204,255,0,0.14)] group-hover:border-[#CCFF00]'
                    }`}
                  >
                    <img
                      src={drop.cardImage}
                      alt={drop.cardName}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 card-img-crisp"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.target as HTMLImageElement).src =
                          'https://images.pokemontcg.io/swsh7/215.png';
                      }}
                    />

                    <div className="holographic-specular opacity-20 group-hover:opacity-85 transition-opacity duration-300" />

                    {/* Top Left Tier / Rank Pill */}
                    <div className="absolute top-2 left-2 z-20">
                      {liveFilter !== 'live' ? (
                        <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-amber-400 text-black shadow-md flex items-center gap-1">
                          <Trophy className="w-2.5 h-2.5" />
                          <span>#{index + 1}</span>
                        </span>
                      ) : isSovereignHit ? (
                        <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-gradient-to-r from-amber-400 to-yellow-300 text-black shadow-md flex items-center gap-1">
                          <Crown className="w-2.5 h-2.5 fill-current" />
                          <span>SOVEREIGN</span>
                        </span>
                      ) : isWhaleHit ? (
                        <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#14F195] text-black shadow-md flex items-center gap-1">
                          <Gem className="w-2.5 h-2.5" />
                          <span>WHALE</span>
                        </span>
                      ) : isHighRollerHit ? (
                        <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-purple-400 text-black shadow-md flex items-center gap-1">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>HIGH ROLLER</span>
                        </span>
                      ) : (
                        <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded-full bg-[#CCFF00] text-black shadow-md flex items-center gap-1">
                          <Flame className="w-2.5 h-2.5" />
                          <span>SIR HIT</span>
                        </span>
                      )}
                    </div>

                    {/* Top Right Live Ticking Timestamp */}
                    <div className="absolute top-2 right-2 z-20">
                      <span
                        className={`text-[9px] font-mono font-black uppercase backdrop-blur-md px-2 py-0.5 rounded-full border flex items-center gap-1 shadow-md ${
                          isJustNow
                            ? 'bg-[#14F195] text-black border-[#14F195]'
                            : 'bg-black/85 text-white border-white/20'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            isJustNow
                              ? 'bg-black animate-ping'
                              : 'bg-[#14F195] shadow-[0_0_6px_#14F195]'
                          }`}
                        />
                        <span>{ageLabel}</span>
                      </span>
                    </div>

                    {/* Bottom Obsidian Price + SOL + Trainer Plate */}
                    <div className="absolute bottom-2 inset-x-2 z-20 bg-black/90 backdrop-blur-md px-2.5 py-2 rounded-xl border border-white/15 space-y-1 shadow-lg">
                      <div className="flex items-center justify-between gap-1 font-mono">
                        <span
                          className={`text-xs font-black tracking-tight ${
                            isSovereignHit
                              ? 'text-amber-300'
                              : isWhaleHit
                              ? 'text-[#14F195]'
                              : 'text-[#CCFF00]'
                          }`}
                        >
                          $
                          {drop.marketPriceUsd.toLocaleString('en-US', {
                            maximumFractionDigits: drop.marketPriceUsd >= 1000 ? 0 : 2,
                          })}
                        </span>
                        <span className="text-[9px] font-bold text-[#14F195]">
                          {formatSolAmount(drop.marketPriceUsd, solPriceUsd)} SOL
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-1 text-[9px] font-mono border-t border-white/10 pt-1">
                        <span className="text-slate-200 font-bold truncate">
                          @{drop.trainer}
                        </span>
                        <span className="text-slate-500 uppercase shrink-0">VERIFIED</span>
                      </div>
                    </div>
                  </div>

                  {/* Card Name & Pack Origin */}
                  <div className="pt-2 px-0.5 text-left space-y-0.5">
                    <span className="text-xs font-black text-white truncate block group-hover:text-[#CCFF00] transition-colors">
                      {drop.cardName}
                    </span>
                    <span
                      className={`text-[10px] font-mono font-bold uppercase tracking-tight truncate block ${
                        isSovereignHit
                          ? 'text-amber-300/90'
                          : isWhaleHit
                          ? 'text-[#14F195]/90'
                          : 'text-slate-400'
                      }`}
                    >
                      {drop.setCode || 'POKÉMINT VAULT'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Free Starter Pack Welcome Bar */}
        {currentUser && !currentUser.hasClaimedFreePack ? (
          <div className="relative rounded-2xl bg-gradient-to-r from-purple-950/80 via-[#0E1019] to-indigo-950/80 border-2 border-[#CCFF00]/60 p-5 md:p-6 shadow-2xl overflow-hidden flex flex-col md:flex-row items-center justify-between gap-5">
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
                  Rip your complimentary 5-card digital booster on the house! Pull authentic digital
                  Pokémon collectibles valued up to <strong className="text-[#CCFF00]">$7.45 USD</strong>.
                </p>
              </div>
            </div>
            <button
              onClick={() => onSelectPack(FREE_WELCOME_PACK, 1)}
              className="lastpack-btn-lime w-full md:w-auto px-6 py-3.5 rounded-xl text-xs font-black uppercase tracking-wider shrink-0 flex items-center justify-center gap-2 active:scale-95 shadow-lg shadow-[#CCFF00]/25 cursor-pointer"
            >
              <Gift className="w-4 h-4 fill-current" />
              <span>Rip 1 Free Pack Now</span>
            </button>
          </div>
        ) : !currentUser ? (
          <div className="relative rounded-2xl bg-[#0B0D14] border border-white/10 p-4 md:p-5 shadow-xl flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-xl bg-[#CCFF00]/15 border border-[#CCFF00]/30 flex items-center justify-center text-[#CCFF00] shrink-0">
                <Gift className="w-6 h-6" />
              </div>
              <div>
                <span className="text-[10px] font-black uppercase text-[#CCFF00] tracking-wider block">
                  SIGNUP BONUS
                </span>
                <h3 className="text-base font-black text-white uppercase tracking-tight">
                  New trainers get 1 free pack on signup!
                </h3>
                <p className="text-xs text-slate-400">
                  Join in seconds and rip your complimentary 5-card welcome booster.
                </p>
              </div>
            </div>
            <button
              onClick={onOpenAuthModal}
              className="lastpack-btn-lime w-full md:w-auto px-5 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider shrink-0 flex items-center justify-center gap-2 active:scale-95 shadow-md cursor-pointer"
            >
              <span>Join Now &amp; Claim Pack</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : null}

        {/* ====================================================================
            RESTRUCTURED PACK TIER FILTER NAVIGATION
           ==================================================================== */}
        <div
          ref={packsRef}
          className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4 pt-2"
        >
          <div className="flex flex-wrap items-center gap-1.5 p-1.5 bg-[#0A0C13] rounded-2xl border border-white/10">
            {[
              { id: 'all', label: 'All Packs', icon: Layers },
              { id: 'sovereign', label: '👑 Sovereign ($100K – $750K)', icon: Crown },
              { id: 'whale', label: '💎 Whale ($2.5K – $25K)', icon: Gem },
              { id: 'high_roller', label: '🔥 High Roller ($100 – $500)', icon: Flame },
              { id: 'standard', label: '⚡ Popular ($15 – $50)', icon: Zap },
              ...(!currentUser?.hasClaimedFreePack
                ? [{ id: 'welcome', label: '🎁 Free Pack', icon: Gift }]
                : []),
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = selectedFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setSelectedFilter(tab.id);
                    sound.playCardFlip();
                  }}
                  className={`flex items-center gap-2 px-3.5 py-2 text-xs font-black uppercase tracking-wider rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                    isActive
                      ? tab.id === 'sovereign'
                        ? 'sovereign-btn-gold'
                        : 'bg-[#CCFF00] text-black shadow-md shadow-[#CCFF00]/20'
                      : 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-3 text-xs text-slate-400 font-bold uppercase tracking-wider">
            <span className="font-mono text-[#14F195] bg-[#14F195]/10 border border-[#14F195]/25 px-2.5 py-1 rounded-lg">
              1 SOL = ${solPriceUsd.toFixed(2)}
            </span>
            <span>
              Showing <span className="text-white font-mono font-black">{filteredPacks.length}</span>{' '}
              Packs
            </span>
          </div>
        </div>

        {/* RESTRUCTURED PACKS GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredPacks.map((pack, idx) => {
            const canAfford = pack.costCoins === 0 || coins >= pack.costCoins;
            return (
              <NextGenPackCard
                key={`${selectedFilter}-${pack.id}`}
                pack={pack}
                canAfford={canAfford}
                coins={coins}
                solPriceUsd={solPriceUsd}
                currentUser={currentUser}
                staggerIndex={idx}
                onRipClick={handleRipClick}
                onExploreClick={(p) => setExploringPack(p)}
              />
            );
          })}
        </div>

        {/* ====================================================================
            ENTERPRISE VAULT INFRASTRUCTURE, SECURITY & SEO COLLECTOR FAQ
           ==================================================================== */}
        <section
          aria-label="PokéMint Enterprise Vault Security and Collector FAQ"
          className="pt-8 space-y-8"
        >
          {/* 4-Pillar Institutional Custody & Settlement Matrix */}
          <div className="obsidian-panel rounded-3xl p-6 sm:p-8 lg:p-10 space-y-6 relative overflow-hidden">
            <span className="pointer-events-none absolute top-3 left-3 w-3.5 h-3.5 border-t border-l border-[#14F195]/50" />
            <span className="pointer-events-none absolute top-3 right-3 w-3.5 h-3.5 border-t border-r border-[#14F195]/50" />

            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-white/10 pb-5">
              <div className="space-y-1.5">
                <span className="text-[10px] font-mono font-black uppercase tracking-[0.25em] text-[#14F195] block">
                  ARCHITECTURE // ENTERPRISE CUSTODY &amp; PROVABLE SETTLEMENT
                </span>
                <h2 className="text-2xl sm:text-3xl font-black uppercase tracking-tight text-white font-display">
                  Military-Grade Digital TCG Vault Infrastructure
                </h2>
              </div>
              <span className="text-xs font-mono text-slate-400">
                18 CURATED TIERS · 436+ INDEXED CARDS · SOLANA MAINNET
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  code: '01 // ON-CHAIN ORACLE',
                  title: 'Solana Mainnet-Beta Settlement',
                  body: 'Every SOL deposit is cryptographically verified directly against Solana Mainnet-Beta RPC with atomic anti-replay signature locks and real-time SOL/USD spot pricing.',
                  accent: 'text-[#14F195] border-[#14F195]/30',
                },
                {
                  code: '02 // PROVABLE POOLS',
                  title: 'Published Pack Odds & Pools',
                  body: 'Inspect complete card pools, peak payout ceilings ($145 up to $5,275,000), and published tier probabilities inside our 3D Pack Explorer prior to every rip.',
                  accent: 'text-amber-300 border-amber-400/30',
                },
                {
                  code: '03 // CLOUD CUSTODY',
                  title: '256-Bit Encrypted Card Vault',
                  body: 'Pulled digital collectibles synchronize to persistent cloud storage protected by HMAC-SHA256 session tokens, verified email recovery, and instant account audit logs.',
                  accent: 'text-[#CCFF00] border-[#CCFF00]/30',
                },
                {
                  code: '04 // INSTANT LIQUIDITY',
                  title: '100% Fair-Market Sell-Back',
                  body: 'Retain high-conviction WOTC holos, Gold Stars, and Modern SIRs in your vault or recycle any card instantly into PokéCoins at 100% published fair-market credit.',
                  accent: 'text-cyan-300 border-cyan-400/30',
                },
              ].map((pillar) => (
                <div
                  key={pillar.code}
                  className="tactical-bezel rounded-2xl p-5 space-y-2.5 hover:border-white/25 transition-colors"
                >
                  <span
                    className={`inline-block text-[10px] font-mono font-black uppercase tracking-widest px-2 py-0.5 rounded bg-black/60 border ${pillar.accent}`}
                  >
                    {pillar.code}
                  </span>
                  <h3 className="text-sm font-black uppercase tracking-tight text-white font-display">
                    {pillar.title}
                  </h3>
                  <p className="text-xs text-slate-400 leading-relaxed">{pillar.body}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Enterprise Collector FAQ (Aligned with Schema.org FAQPage JSON-LD) */}
          <div className="obsidian-panel rounded-3xl p-6 sm:p-8 space-y-5">
            <div className="space-y-1">
              <span className="text-[10px] font-mono font-black uppercase tracking-[0.25em] text-amber-300 block">
                KNOWLEDGE BASE // COLLECTOR BRIEFING
              </span>
              <h2 className="text-xl sm:text-2xl font-black uppercase tracking-tight text-white font-display">
                Frequently Asked Questions — Digital Pokémon TCG Mystery Packs
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  q: 'What is PokéMint and the $750,000 Sovereign Vault Pack?',
                  a: 'PokéMint is an institutional-grade, Solana-settled digital Pokémon TCG mystery pack vault featuring 18 curated pack tiers — from a complimentary Free Welcome Pack on signup and $15 classics (Scarlet & Violet: 151, Team Rocket 2000, Lost Origin, Crown Zenith, Prismatic Evolutions) up to the flagship $750,000 Sovereign Vault Pack containing Pop 1 trophy and 1st Edition Shadowless grails valued up to $5,275,000.',
                },
                {
                  q: 'How do Solana (SOL) deposits and live oracle rates work?',
                  a: 'PokéMint streams real-time SOL/USD spot rates across every pack, card, and deposit bundle. Connect Phantom or Solflare for 1-click Solana Mainnet funding (or scan Solana Pay QR), and receive instant PokéCoin credit upon on-chain confirmation — with up to +30% bonus PokéCoins on larger bundles.',
                },
                {
                  q: 'Can I inspect every card and drop probability before ripping?',
                  a: 'Yes. Click any 3D metallic booster pack on PokéMint to launch the interactive Pack Explorer complete with procedural studio audio, full card-by-card market valuations, and transparent tier odds before spending a single PokéCoin.',
                },
                {
                  q: 'How does the Cloud Custody Vault and 100% instant sell-back work?',
                  a: 'Every card you pull can be stored in your cloud-synced Trainer Vault — contributing to your Global Leaderboard portfolio ranking — or converted immediately back into PokéCoins at 100% fair-market credit so you can chase your next grail without friction.',
                },
              ].map((faq) => (
                <details
                  key={faq.q}
                  open
                  className="group tactical-bezel rounded-2xl p-5 open:border-white/20 transition-all"
                >
                  <summary className="flex items-start justify-between gap-3 cursor-pointer list-none font-bold text-sm text-white">
                    <span>{faq.q}</span>
                    <ChevronDown className="w-4 h-4 text-[#CCFF00] shrink-0 mt-0.5 group-open:rotate-180 transition-transform" />
                  </summary>
                  <p className="text-xs text-slate-400 leading-relaxed mt-3 pt-3 border-t border-white/[0.07]">
                    {faq.a}
                  </p>
                </details>
              ))}
            </div>
          </div>
        </section>
      </div>

      {/* FLOATING BOTTOM-RIGHT DUAL LISTING TOAST */}
      {showPackToast && (
        <div className="fixed bottom-4 right-4 z-40 obsidian-panel border-beam-emerald rounded-2xl p-3.5 shadow-2xl flex items-center gap-3 w-[calc(100vw-2rem)] sm:w-auto sm:min-w-[410px] max-w-md backdrop-blur-xl group transition-all duration-300">
          <div className="relative w-11 h-11 shrink-0 rounded-xl overflow-hidden border border-[#CCFF00]/50 shadow-md">
            <img
              src="/pokey-coin-jupiter.webp"
              alt="POKEY Coin"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex-1 min-w-0 pr-1">
            <div className="flex items-center gap-1.5 mb-0.5">
              <span className="flex h-1.5 w-1.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#CCFF00] opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-[#CCFF00]" />
              </span>
              <span className="text-[10px] font-black uppercase text-[#CCFF00] tracking-wider block">
                TOKEN LISTINGS LIVE
              </span>
            </div>
            <h4 className="text-sm font-black text-white uppercase tracking-tight truncate">
              POKEY Coin
            </h4>
            <p className="text-xs text-slate-300 font-bold tracking-wide truncate">
              Buy on <span className="text-cyan-300">Jupiter</span> &amp;{' '}
              <span className="text-amber-300">MoonShoot</span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-1.5 shrink-0">
            <a
              href={JUPITER_BUY_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="lastpack-btn-lime text-[11px] font-black uppercase px-3 py-1.5 rounded-lg shrink-0 whitespace-nowrap active:scale-95 cursor-pointer shadow-md hover:scale-105 transition-transform"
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
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
            title="Dismiss"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* INTERACTIVE 3D PACK EXPLORER MODAL (WITH LIVE TILT-RIPS HYPE MUSIC) */}
      <PackExplorerModal
        pack={exploringPack}
        onClose={() => setExploringPack(null)}
        coins={coins}
        currentUser={currentUser}
        onRipPack={handleRipClick}
        onInspectCard={onInspectCard}
      />

      {/* "HOW IT WORKS" MODAL */}
      {isHowItWorksOpen && (
        <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4">
          <div className="obsidian-modal-shell rounded-3xl max-w-lg w-full p-6 shadow-2xl relative">
            <button
              onClick={() => setIsHowItWorksOpen(false)}
              className="absolute top-4 right-4 text-slate-400 hover:text-white p-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-400/30 flex items-center justify-center text-amber-300">
                <Crown className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-base font-black text-white uppercase tracking-tight">
                  How PokéMint Works
                </h3>
                <p className="text-xs text-slate-400">
                  Home of the $750,000 Sovereign Pack · Verified SOL On-Chain.
                </p>
              </div>
            </div>

            <div className="space-y-3.5 text-xs text-slate-300">
              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
                <span className="text-amber-300 font-black uppercase tracking-wider block text-[10px]">
                  STEP 1: FUND WITH SOLANA (SOL)
                </span>
                <p>
                  Deposit SOL via 1-click Phantom/Solflare wallet or Solana Pay QR at live real-time
                  SOL/USD rates (currently <strong className="text-[#14F195]">${solPriceUsd.toFixed(2)}/SOL</strong>).
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
                <span className="text-[#CCFF00] font-black uppercase tracking-wider block text-[10px]">
                  STEP 2: CHOOSE YOUR TIER ($15 TO $750,000)
                </span>
                <p>
                  Rip anything from $15 Scarlet &amp; Violet 151 packs up to the legendary{' '}
                  <strong className="text-amber-300">$750,000 Sovereign Vault Pack</strong> featuring
                  Pop 1 grails up to $5,275,000.
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-1">
                <span className="text-[#14F195] font-black uppercase tracking-wider block text-[10px]">
                  STEP 3: VAULT OR 100% INSTANT SELL-BACK
                </span>
                <p>
                  Keep rare hits in your cloud-synced digital vault or instantly recycle cards back
                  into PokéCoins at 100% fair market credit.
                </p>
              </div>
            </div>

            <div className="pt-5">
              <button
                onClick={() => setIsHowItWorksOpen(false)}
                className="sovereign-btn-gold w-full py-3.5 rounded-xl text-xs font-black uppercase tracking-wider active:scale-95 cursor-pointer"
              >
                GOT IT · ENTER THE VAULT
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
