import React, { useEffect, useState, useRef, useMemo } from 'react';
import { BoosterPack, PokemonCard, UserProfile } from '../types/pokemon';
import { useLiveSolPrice, formatSolAmount } from '../hooks/useLiveSolPrice';
import { sound } from '../utils/audio';
import {
  X,
  Crown,
  Gem,
  Flame,
  Sparkles,
  Gift,
  Zap,
  Volume2,
  VolumeX,
  Coins,
  Eye,
  ShieldCheck,
  Music,
} from 'lucide-react';
import { SolanaMark } from './Navbar';

interface PackExplorerModalProps {
  pack: BoosterPack | null;
  onClose: () => void;
  coins: number;
  currentUser?: UserProfile | null;
  onRipPack: (pack: BoosterPack, count: number) => void;
  onInspectCard?: (cardId: string) => void;
}

export const PackExplorerModal: React.FC<PackExplorerModalProps> = ({
  pack,
  onClose,
  coins,
  currentUser,
  onRipPack,
  onInspectCard,
}) => {
  const { priceUsd: solPriceUsd } = useLiveSolPrice();
  const [musicState, setMusicState] = useState({
    isPlaying: sound.isMusicPlaying(),
    isEnabled: sound.isMusicEnabled(),
    isMuted: sound.isMuted(),
  });
  const [tilt, setTilt] = useState({ x: 0, y: 0, sx: 50, sy: 50 });
  const [hovered, setHovered] = useState(false);
  const packStageRef = useRef<HTMLDivElement>(null);

  // Start engaging Tilt-style hype music automatically whenever exploring a pack
  useEffect(() => {
    if (!pack) return;
    sound.startPackMusic('explore');
    const unsub = sound.subscribeMusicState((st) => {
      setMusicState({
        isPlaying: st.isPlaying,
        isEnabled: st.isEnabled,
        isMuted: st.isMuted,
      });
    });

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      unsub();
      window.removeEventListener('keydown', handleKeyDown);
      sound.stopPackMusic();
    };
  }, [pack?.id]);

  // Unique cards in pack sorted by highest TCG market value first
  const sortedPool = useMemo(() => {
    if (!pack) return [];
    const uniqueMap = new Map<string, PokemonCard>();
    pack.cardPool.forEach((c) => {
      if (!uniqueMap.has(c.id)) uniqueMap.set(c.id, c);
    });
    return Array.from(uniqueMap.values()).sort(
      (a, b) => (b.tcgplayer?.marketPrice || 0) - (a.tcgplayer?.marketPrice || 0)
    );
  }, [pack]);

  if (!pack) return null;

  const isFree = pack.costCoins === 0 || pack.id === 'welcome-starter-booster';
  const isSovereign = pack.tier === 'sovereign' || pack.costCoins >= 100000000;
  const isWhale = !isSovereign && (pack.tier === 'whale' || pack.costCoins >= 2500000);
  const isHighRoller = !isSovereign && !isWhale && (pack.tier === 'high_roller' || pack.costCoins >= 100000);
  const packUsd = pack.costCoins / 1000;
  const maxPayout = pack.maxPayoutUsd || pack.topGrailCards[0]?.marketValueUsd || 350;
  const canAfford = isFree || coins >= pack.costCoins;
  const packImgSrc = pack.customPackImage || '/packs/pack-standard-obsidian.jpg';
  const isStudioJpg = packImgSrc.endsWith('.jpg');

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!packStageRef.current) return;
    const rect = packStageRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    setTilt({
      x: ((y - rect.height / 2) / (rect.height / 2)) * -16,
      y: ((x - rect.width / 2) / (rect.width / 2)) * 16,
      sx: (x / rect.width) * 100,
      sy: (y / rect.height) * 100,
    });
  };

  const handleRipAndClose = (count: number) => {
    onClose();
    onRipPack(pack, count);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/88 backdrop-blur-xl animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full max-w-6xl max-h-[92vh] rounded-[2rem] overflow-hidden flex flex-col obsidian-modal-shell animate-modal-spring ${
          isSovereign ? 'border-beam-gold' : 'border-beam-emerald'
        }`}
      >
        {/* Top Specular Hairline */}
        <div
          className={`absolute top-0 inset-x-12 h-px pointer-events-none ${
            isSovereign
              ? 'bg-gradient-to-r from-transparent via-amber-300/80 to-transparent'
              : 'bg-gradient-to-r from-transparent via-[#CCFF00]/60 to-transparent'
          }`}
        />

        {/* Modal Top HUD */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-5 sm:px-7 py-4 border-b border-white/10 bg-black/50 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full flex items-center gap-1.5 border shrink-0 ${
                isSovereign
                  ? 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  : isWhale
                  ? 'bg-[#14F195]/15 border-[#14F195]/40 text-[#14F195]'
                  : 'bg-[#CCFF00]/15 border-[#CCFF00]/40 text-[#CCFF00]'
              }`}
            >
              {isSovereign ? (
                <Crown className="w-3 h-3 fill-current" />
              ) : isWhale ? (
                <Gem className="w-3 h-3" />
              ) : isHighRoller ? (
                <Flame className="w-3 h-3" />
              ) : isFree ? (
                <Gift className="w-3 h-3" />
              ) : (
                <Sparkles className="w-3 h-3" />
              )}
              <span>{pack.tierLabel || pack.badge}</span>
            </span>
            <h2 className="text-base sm:text-xl font-black text-white uppercase tracking-tight font-display truncate">
              {pack.name}
            </h2>
            <span className="hidden md:inline text-[10px] font-mono text-slate-400 bg-white/[0.05] px-2 py-0.5 rounded-full border border-white/10">
              {pack.setNumber}
            </span>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Live Tilt-Rips Style Music Equalizer Toggle Pill */}
            <button
              type="button"
              onClick={() => sound.toggleMusic()}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[11px] font-black uppercase tracking-wider transition-all cursor-pointer ${
                musicState.isPlaying
                  ? 'bg-[#CCFF00]/15 border-[#CCFF00]/50 text-[#CCFF00] shadow-[0_0_20px_rgba(204,255,0,0.2)]'
                  : 'bg-white/[0.04] border-white/15 text-slate-400 hover:text-white'
              }`}
              title={musicState.isPlaying ? 'Pause Pack Explorer Music' : 'Play Pack Explorer Music'}
            >
              {musicState.isPlaying ? (
                <>
                  <div className="flex items-end gap-[2px] h-3.5 w-3.5">
                    <span className="w-[2.5px] bg-[#CCFF00] rounded-full eq-bar-1" />
                    <span className="w-[2.5px] bg-[#14F195] rounded-full eq-bar-2" />
                    <span className="w-[2.5px] bg-[#CCFF00] rounded-full eq-bar-3" />
                    <span className="w-[2.5px] bg-amber-300 rounded-full eq-bar-4" />
                  </div>
                  <span>HYPE TRACK ON</span>
                </>
              ) : (
                <>
                  <Music className="w-3.5 h-3.5" />
                  <span>MUSIC OFF</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Close Explorer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Main Split Body */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* LEFT: Interactive 3D Floating Pack Pedestal & Instant Rip Bar */}
          <div className="lg:col-span-5 p-6 sm:p-7 flex flex-col justify-between bg-gradient-to-b from-black/60 via-[#070910] to-black/70 border-b lg:border-b-0 lg:border-r border-white/10 relative overflow-hidden">
            {/* Volumetric Spotlight Behind 3D Pack */}
            <div
              className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full blur-3xl opacity-45 pointer-events-none animate-slow-spin"
              style={{
                background: isSovereign
                  ? 'radial-gradient(circle, rgba(250,204,21,0.65) 0%, rgba(245,158,11,0.22) 50%, transparent 72%)'
                  : isWhale
                  ? 'radial-gradient(circle, rgba(20,241,149,0.55) 0%, rgba(56,189,248,0.25) 50%, transparent 72%)'
                  : 'radial-gradient(circle, rgba(204,255,0,0.45) 0%, rgba(168,85,247,0.25) 50%, transparent 72%)',
              }}
            />

            {/* Interactive 3D Pack Container */}
            <div className="relative z-10 flex flex-col items-center justify-center py-4">
              <div
                ref={packStageRef}
                onMouseMove={handleMouseMove}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => {
                  setHovered(false);
                  setTilt({ x: 0, y: 0, sx: 50, sy: 50 });
                }}
                className="relative w-56 sm:w-64 h-80 flex items-center justify-center cursor-grab active:cursor-grabbing select-none transition-transform duration-150 ease-out"
                style={{
                  transform: hovered
                    ? `perspective(1100px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) scale3d(1.06, 1.06, 1.06)`
                    : 'perspective(1100px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
                }}
              >
                <img
                  src={packImgSrc}
                  alt={pack.name}
                  className={`w-full h-full object-contain drop-shadow-[0_30px_60px_rgba(0,0,0,0.95)] ${
                    isStudioJpg ? 'studio-render-blend rounded-2xl scale-105' : ''
                  }`}
                />
                <div
                  className="absolute inset-4 rounded-2xl pointer-events-none transition-opacity duration-200 mix-blend-color-dodge"
                  style={{
                    opacity: hovered ? 0.65 : 0.15,
                    background: `linear-gradient(${110 + tilt.y * 3}deg, transparent 18%, rgba(255,255,255,0.45) ${tilt.sx}%, rgba(250,204,21,0.35) ${Math.min(
                      96,
                      tilt.sx + 14
                    )}%, rgba(20,241,149,0.28) ${Math.min(100, tilt.sx + 25)}%, transparent 90%)`,
                  }}
                />
              </div>
              <div
                className={`w-48 h-5 rounded-[100%] blur-md -mt-2 pointer-events-none ${
                  isSovereign ? 'bg-amber-400/40' : 'bg-[#CCFF00]/25'
                }`}
              />
              <span className="text-[10px] font-mono uppercase tracking-widest text-slate-500 mt-2">
                Move cursor across pack to inspect 3D foil
              </span>
            </div>

            {/* Pricing & Direct Rip Controls */}
            <div className="relative z-10 space-y-4 pt-4 border-t border-white/10">
              <p className="text-xs text-slate-300 leading-relaxed">{pack.description}</p>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Pack Price
                  </span>
                  {isFree ? (
                    <span className="text-base font-black font-mono text-[#CCFF00]">
                      FREE ($7.45)
                    </span>
                  ) : (
                    <>
                      <span
                        className={`text-base font-black font-mono block ${
                          isSovereign ? 'text-amber-300' : 'text-white'
                        }`}
                      >
                        $
                        {packUsd.toLocaleString('en-US', {
                          minimumFractionDigits: packUsd >= 100 ? 0 : 2,
                          maximumFractionDigits: packUsd >= 100 ? 0 : 2,
                        })}
                      </span>
                      <span className="text-[11px] font-mono text-[#14F195] flex items-center gap-1 mt-0.5">
                        <SolanaMark className="w-3 h-3" />
                        <span>≈ {formatSolAmount(packUsd, solPriceUsd)} SOL</span>
                      </span>
                    </>
                  )}
                </div>

                <div className="p-3 rounded-xl bg-white/[0.04] border border-white/10">
                  <span className="text-[10px] font-bold uppercase text-slate-400 block">
                    Peak Vault Grail
                  </span>
                  <span
                    className={`text-base font-black font-mono block ${
                      isSovereign ? 'text-amber-300' : 'text-[#CCFF00]'
                    }`}
                  >
                    $
                    {maxPayout.toLocaleString('en-US', {
                      maximumFractionDigits: maxPayout >= 1000 ? 0 : 2,
                    })}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400 block mt-0.5">
                    {pack.cardCount} Digital Cards / Rip
                  </span>
                </div>
              </div>

              {isFree ? (
                <button
                  type="button"
                  disabled={!!currentUser?.hasClaimedFreePack}
                  onClick={() => handleRipAndClose(1)}
                  className={`w-full py-3.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-2 transition-all ${
                    currentUser?.hasClaimedFreePack
                      ? 'bg-white/[0.05] text-slate-500 border border-white/10 cursor-not-allowed'
                      : 'lastpack-btn-lime shadow-lg shadow-[#CCFF00]/25 cursor-pointer active:scale-95'
                  }`}
                >
                  <Gift className="w-4 h-4" />
                  <span>
                    {currentUser?.hasClaimedFreePack
                      ? '1/1 Free Pack Already Claimed'
                      : currentUser
                      ? 'Rip Your 1 Free Welcome Pack'
                      : 'Sign Up to Claim Free Pack'}
                  </span>
                </button>
              ) : (
                <div className="grid grid-cols-5 gap-2">
                  <button
                    type="button"
                    onClick={() => handleRipAndClose(1)}
                    className={`col-span-2 py-3.5 px-3 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 ${
                      isSovereign
                        ? 'sovereign-btn-gold'
                        : canAfford
                        ? 'lastpack-btn-lime'
                        : 'bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/20'
                    }`}
                  >
                    {isSovereign ? (
                      <Crown className="w-3.5 h-3.5 fill-current" />
                    ) : (
                      <Zap className="w-3.5 h-3.5 fill-current" />
                    )}
                    <span>{canAfford ? 'Rip 1x' : 'Deposit SOL'}</span>
                  </button>
                  {[3, 5, 10].map((qty) => (
                    <button
                      key={qty}
                      type="button"
                      onClick={() => handleRipAndClose(qty)}
                      className={`py-3.5 rounded-xl text-xs font-black uppercase border cursor-pointer active:scale-95 transition-all ${
                        coins >= pack.costCoins * qty
                          ? 'bg-white/[0.06] hover:bg-white/[0.12] text-white border-white/15'
                          : 'bg-black/40 text-slate-500 border-white/5 hover:border-white/15'
                      }`}
                    >
                      {qty}x
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 text-[10px] text-slate-400 bg-white/[0.03] border border-white/10 rounded-xl px-3 py-2">
                <ShieldCheck className="w-3.5 h-3.5 text-[#14F195] shrink-0" />
                <span>
                  100% digital collectibles · Instant 100% PokéCoin sell-back · Verified on-chain
                  SOL settlement.
                </span>
              </div>
            </div>
          </div>

          {/* RIGHT: Pullable Card Pool Gallery & Top Chases */}
          <div className="lg:col-span-7 p-6 sm:p-7 space-y-5 bg-[#06070C]/80">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-black uppercase tracking-widest text-[#CCFF00] flex items-center gap-1.5">
                  <Flame className="w-3.5 h-3.5" />
                  INSIDE THIS PACK ({sortedPool.length} AUTHENTIC DIGITAL CARDS)
                </span>
                <h3 className="text-lg font-black text-white uppercase tracking-tight font-display mt-0.5">
                  Chase Grails &amp; Full Drop Pool
                </h3>
              </div>

              {pack.oddsRating && (
                <span className="text-[10px] font-mono font-bold px-3 py-1 rounded-full bg-white/[0.05] border border-white/10 text-amber-300">
                  {pack.oddsRating}
                </span>
              )}
            </div>

            {/* Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 max-h-[540px] overflow-y-auto pr-1">
              {sortedPool.map((card) => {
                const price = card.tcgplayer?.marketPrice || 0.25;
                const isMythic = price >= 1000;
                const isRareHit =
                  card.rarity.includes('Secret') ||
                  card.rarity.includes('Special') ||
                  card.rarity.includes('Hyper');

                return (
                  <div
                    key={card.id}
                    onClick={() => {
                      sound.playCardFlip();
                      if (onInspectCard) onInspectCard(card.id);
                    }}
                    className={`group relative rounded-2xl p-2 bg-black/70 border transition-all duration-200 hover:-translate-y-1 cursor-pointer flex flex-col justify-between space-y-2 ${
                      isMythic
                        ? 'border-amber-400/60 hover:border-amber-300 shadow-[0_0_24px_rgba(245,158,11,0.18)]'
                        : isRareHit
                        ? 'border-purple-500/45 hover:border-[#CCFF00]'
                        : 'border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="relative aspect-[2.5/3.5] rounded-xl overflow-hidden bg-slate-950">
                      <img
                        src={card.images.small || card.images.large}
                        alt={card.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 card-img-crisp"
                        referrerPolicy="no-referrer"
                      />
                      {(isMythic || isRareHit) && (
                        <div className="holographic-specular opacity-0 group-hover:opacity-75 transition-opacity" />
                      )}
                      {isMythic && (
                        <span className="absolute top-1.5 left-1.5 text-[8px] font-black uppercase px-1.5 py-0.5 rounded bg-amber-400 text-black shadow">
                          GRAIL
                        </span>
                      )}
                      <div className="absolute bottom-1.5 right-1.5 p-1 rounded-full bg-black/75 text-slate-300 group-hover:text-white">
                        <Eye className="w-3 h-3" />
                      </div>
                    </div>

                    <div className="space-y-0.5 px-0.5">
                      <div className="text-[11px] font-bold text-white truncate group-hover:text-[#CCFF00] transition-colors">
                        {card.name}
                      </div>
                      <div className="flex items-center justify-between text-[10px] font-mono">
                        <span className={isMythic ? 'text-amber-300 font-black' : 'text-emerald-400 font-bold'}>
                          $
                          {price.toLocaleString('en-US', {
                            minimumFractionDigits: price >= 1000 ? 0 : 2,
                            maximumFractionDigits: price >= 1000 ? 0 : 2,
                          })}
                        </span>
                        <span className="text-slate-400 flex items-center gap-0.5">
                          <Coins className="w-2.5 h-2.5 text-amber-400" />
                          {card.coinSellValue >= 1000000
                            ? `${(card.coinSellValue / 1000000).toFixed(1)}M`
                            : card.coinSellValue >= 1000
                            ? `${(card.coinSellValue / 1000).toFixed(0)}K`
                            : card.coinSellValue}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
