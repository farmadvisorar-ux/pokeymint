import React, { useState, useEffect, useRef } from 'react';
import { BoosterPack, PokemonCard } from '../types/pokemon';
import { simulatePackRip, POKEMON_CARD_BACK } from '../services/pokemonTcgApi';
import {
  Sparkles,
  ArrowLeft,
  RefreshCw,
  Coins,
  Eye,
  CheckCircle,
  Zap,
  Package,
  Crown,
  Music,
} from 'lucide-react';
import { sound } from '../utils/audio';

interface PackRippingStageProps {
  pack: BoosterPack;
  packCount: number;
  onBack: () => void;
  onKeepCards: (cards: PokemonCard[]) => void;
  onSellCards: (cards: PokemonCard[], totalCoins: number) => void;
  onInspectCard: (card: PokemonCard) => void;
  userCoins: number;
  onRipAgain: (pack: BoosterPack, count: number) => void;
  onOpenCoinStore: (variant?: 'modal' | 'slide-over') => void;
}

interface RevealCardState {
  id: string;
  card: PokemonCard;
  isFlipped: boolean;
  isSold: boolean;
  isStashed?: boolean;
}

export const PackRippingStage: React.FC<PackRippingStageProps> = ({
  pack,
  packCount,
  onBack,
  onKeepCards,
  onSellCards,
  onInspectCard,
  userCoins,
  onRipAgain,
  onOpenCoinStore,
}) => {
  // Stage states: 'sealed' -> 'tearing' -> 'revealing' -> 'summary'
  const [stage, setStage] = useState<'sealed' | 'tearing' | 'revealing' | 'summary'>('sealed');
  const [cards, setCards] = useState<RevealCardState[]>([]);
  const [packTilt, setPackTilt] = useState<{ x: number; y: number; sx: number; sy: number }>({
    x: 0,
    y: 0,
    sx: 50,
    sy: 50,
  });
  const [packHovered, setPackHovered] = useState(false);
  const [cardTilts, setCardTilts] = useState<
    Record<number, { x: number; y: number; sx: number; sy: number }>
  >({});
  const [musicPlaying, setMusicPlaying] = useState<boolean>(sound.isMusicPlaying());
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const isFree = pack.costCoins === 0 || pack.id === 'welcome-starter-booster';
  const isSovereign = pack.tier === 'sovereign' || pack.costCoins >= 100000000;
  const isWhale = !isSovereign && (pack.tier === 'whale' || pack.costCoins >= 2500000);

  // Cohesive 3D Obsidian Studio Pack Render
  const packImage =
    pack.customPackImage ||
    (isFree
      ? '/packs/pack-free-starter.jpg'
      : isSovereign
      ? '/packs/pack-750k-sovereign.jpg'
      : isWhale
      ? '/packs/pack-2500-supernova.jpg'
      : pack.costCoins >= 500000
      ? '/packs/pack-500-goldstar.jpg'
      : pack.costCoins >= 100000
      ? '/packs/pack-100-moonbreon.jpg'
      : '/packs/pack-standard-obsidian.jpg');

  const isStudioJpg = packImage.endsWith('.jpg');

  // Start engaging Tilt-style pack-ripping soundtrack upon entering stage
  useEffect(() => {
    sound.startPackMusic('explore');
    const unsub = sound.subscribeMusicState((st) => {
      setMusicPlaying(st.isPlaying);
    });
    return () => {
      unsub();
      sound.stopPackMusic();
    };
  }, []);

  // Initialize ripped cards and immediately save to vault
  const hasSavedRef = useRef(false);
  useEffect(() => {
    if (hasSavedRef.current) return;
    hasSavedRef.current = true;

    let generatedCards: PokemonCard[] = [];
    for (let i = 0; i < packCount; i++) {
      generatedCards = [...generatedCards, ...simulatePackRip(pack)];
    }

    // Immediately guarantee cards are locked in the user's Vault
    onKeepCards(generatedCards);

    setCards(
      generatedCards.map((c, idx) => ({
        id: `${c.id}-${idx}-${Date.now()}`,
        card: c,
        isFlipped: false,
        isSold: false,
        isStashed: false,
      }))
    );
  }, [pack, packCount, onKeepCards]);

  // Handle foil tearing with cinematic adrenaline build & drop
  const handleTearFoil = () => {
    if (stage !== 'sealed') return;

    sound.playFoilTear();
    sound.setPackMusicMode('tearing');
    setStage('tearing');
    triggerFoilSparks();

    // Suspenseful 1.4s foil tear & cards rising out sequence
    setTimeout(() => {
      setStage('revealing');
      sound.setPackMusicMode('reveal');
      sound.playCardSlide();
    }, 1400);
  };

  // Flip an individual card with 3D animation and rarity audio
  const handleFlipCard = (index: number) => {
    setCards((prev) => {
      if (prev[index]?.isFlipped) return prev;
      const next = [...prev];
      next[index] = { ...next[index], isFlipped: true };

      const card = next[index].card;
      const price = card.tcgplayer?.marketPrice || 0;
      const isSecret =
        price >= 100 ||
        card.rarity === 'Special Illustration Rare' ||
        card.rarity === 'Hyper Rare / Gold' ||
        card.rarity === 'Secret Rare' ||
        card.rarity === 'Illustration Rare';
      const isRare = card.rarity === 'Rare Holo' || card.rarity === 'Double Rare';

      if (isSecret) {
        sound.playJackpot();
        sound.setPackMusicMode('jackpot');
        triggerConfetti(price >= 1000);
      } else if (isRare) {
        sound.playHoloReveal();
      } else {
        sound.playCardFlip();
      }

      return next;
    });
  };

  // Reveal all cards with suspenseful cinematic pacing
  const [isRevealingAll, setIsRevealingAll] = useState(false);
  const handleRevealAll = () => {
    if (isRevealingAll) return;
    setIsRevealingAll(true);

    const hiddenIndices = cards
      .map((c, i) => (!c.isFlipped ? i : -1))
      .filter((i) => i !== -1);

    if (hiddenIndices.length === 0) {
      setIsRevealingAll(false);
      setStage('summary');
      return;
    }

    hiddenIndices.forEach((cardIdx, seq) => {
      setTimeout(() => {
        handleFlipCard(cardIdx);
        if (seq === hiddenIndices.length - 1) {
          setIsRevealingAll(false);
          setStage('summary');
        }
      }, (seq + 1) * 700);
    });
  };

  // Sell individual card back for 100% PokéCoins
  const handleSellSingleCard = (index: number) => {
    const target = cards[index];
    if (target.isSold) return;

    sound.playCoins();
    onSellCards([target.card], target.card.coinSellValue);

    setCards((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], isSold: true, isStashed: false };
      return next;
    });
  };

  // Stash individual card into vault
  const handleStashSingleCard = (index: number) => {
    const target = cards[index];
    if (target.isSold) return;

    sound.playCardSlide();
    setCards((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], isStashed: true };
      return next;
    });
  };

  // Sell all unsold cards
  const handleSellAllUnsold = () => {
    const unsold = cards.filter((c) => !c.isSold);
    if (unsold.length === 0) return;

    const totalCoins = unsold.reduce((sum, c) => sum + c.card.coinSellValue, 0);
    sound.playCoins();
    onSellCards(
      unsold.map((c) => c.card),
      totalCoins
    );

    setCards((prev) => prev.map((c) => ({ ...c, isSold: true, isStashed: false })));
  };

  // Keep cards in vault & exit
  const handleKeepAllUnsold = () => {
    sound.playCardSlide();
    onBack();
  };

  // Rip again
  const handleRipAgainClick = () => {
    if (pack.costCoins > 0 && userCoins < pack.costCoins * packCount) {
      onOpenCoinStore('slide-over');
      return;
    }

    onRipAgain(pack, packCount);
    hasSavedRef.current = false;

    let generatedCards: PokemonCard[] = [];
    for (let i = 0; i < packCount; i++) {
      generatedCards = [...generatedCards, ...simulatePackRip(pack)];
    }

    onKeepCards(generatedCards);

    setCards(
      generatedCards.map((c, idx) => ({
        id: `${c.id}-${idx}-${Date.now()}`,
        card: c,
        isFlipped: false,
        isSold: false,
        isStashed: false,
      }))
    );

    setStage('sealed');
    sound.setPackMusicMode('explore');
    sound.playCardSlide();
  };

  // Foil Rip Metallic Spark Burst
  const triggerFoilSparks = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const sparkColors = isSovereign
      ? ['#FDE047', '#F59E0B', '#FFFBEB', '#14F195']
      : ['#CCFF00', '#14F195', '#38BDF8', '#FFFFFF'];

    const sparks = Array.from({ length: 75 }, () => ({
      x: canvas.width / 2 + (Math.random() - 0.5) * 260,
      y: canvas.height / 2 - 120,
      vx: (Math.random() - 0.5) * 18,
      vy: (Math.random() - 0.75) * 14,
      color: sparkColors[Math.floor(Math.random() * sparkColors.length)],
      size: Math.random() * 4 + 2,
      alpha: 1,
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;
      sparks.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.25;
        p.alpha -= 0.022;
        if (p.alpha > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.fillStyle = p.color;
          ctx.shadowBlur = 12;
          ctx.shadowColor = p.color;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
      if (alive) requestAnimationFrame(render);
      else ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
    render();
  };

  // Upgraded Sovereign / Prismatic Confetti Particle Simulation
  const triggerConfetti = (isMegaGrail = false) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = isMegaGrail
      ? ['#FDE047', '#F59E0B', '#FFFBEB', '#14F195', '#CCFF00', '#FFFFFF']
      : ['#CCFF00', '#FFD700', '#14F195', '#38BDF8', '#A855F7', '#FFFFFF'];

    const count = isMegaGrail ? 210 : 135;
    const particles = Array.from({ length: count }, () => ({
      x: canvas.width / 2 + (Math.random() * 380 - 190),
      y: canvas.height / 2 - 90,
      vx: (Math.random() - 0.5) * 24,
      vy: (Math.random() - 0.85) * 22,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 9 + 4,
      rotation: Math.random() * 360,
      vr: (Math.random() - 0.5) * 16,
      alpha: 1,
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.36;
        p.rotation += p.vr;
        p.alpha -= 0.011;

        if (p.alpha > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.alpha);
          ctx.translate(p.x, p.y);
          ctx.rotate((p.rotation * Math.PI) / 180);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 1.5);
          ctx.restore();
        }
      });

      if (alive) {
        requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    render();
  };

  const unsoldCards = cards.filter((c) => !c.isSold);
  const totalUnsoldCoins = unsoldCards.reduce((sum, c) => sum + c.card.coinSellValue, 0);
  const totalMarketUsd = cards.reduce((sum, c) => sum + (c.card.tcgplayer?.marketPrice || 1), 0);
  const allRevealed = cards.length > 0 && cards.every((c) => c.isFlipped);

  return (
    <div className="relative min-h-[92vh] flex flex-col justify-between max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-3 select-none space-arena-bg cosmic-nebula overflow-hidden">
      {/* Tier-Specific Volumetric Atmospheric Backlight */}
      <div
        className="pointer-events-none fixed inset-0 z-0 opacity-60"
        style={{
          background: isSovereign
            ? 'radial-gradient(ellipse 65% 45% at 50% 25%, rgba(245, 158, 11, 0.16), transparent 70%)'
            : isWhale
            ? 'radial-gradient(ellipse 65% 45% at 50% 25%, rgba(20, 241, 149, 0.14), transparent 70%)'
            : 'radial-gradient(ellipse 65% 45% at 50% 25%, rgba(204, 255, 0, 0.11), transparent 70%)',
        }}
      />

      {/* Confetti & Foil Spark Canvas */}
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-50 w-full h-full" />

      {/* Floating Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-3 z-30">
        <button
          onClick={handleKeepAllUnsold}
          className="flex items-center gap-2 text-xs font-black uppercase text-slate-300 hover:text-white transition-all px-4 py-2 rounded-xl bg-black/60 hover:bg-black/80 backdrop-blur-xl border border-white/15 cursor-pointer shadow-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit Stage</span>
        </button>

        <div className="text-center">
          <div className="flex items-center justify-center gap-2">
            {isSovereign && <Crown className="w-4 h-4 text-amber-300 fill-amber-300" />}
            <span
              className={`text-sm md:text-lg font-black uppercase tracking-tight font-display drop-shadow ${
                isSovereign ? 'gold-metallic-text' : 'text-white'
              }`}
            >
              {pack.name}
            </span>
            {isFree ? (
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#CCFF00] text-black shadow-md shadow-[#CCFF00]/30 animate-pulse">
                100% FREE WELCOME
              </span>
            ) : (
              <span className="text-[#CCFF00] font-mono text-xs font-bold">
                ({packCount}x Pack{packCount > 1 ? 's' : ''})
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 font-medium">
            {stage === 'sealed'
              ? 'Click the foil pack or button below to tear open'
              : 'Click each card to flip and reveal your digital vault pulls'}
          </p>
        </div>

        {/* Right HUD Controls: Music EQ Toggle + Reveal All + Coin Pill */}
        <div className="flex items-center gap-2.5">
          {/* Live Tilt-Rips Style Soundtrack Toggle */}
          <button
            type="button"
            onClick={() => sound.toggleMusic()}
            className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-[11px] font-black uppercase tracking-wider backdrop-blur-xl transition-all cursor-pointer shadow-lg ${
              musicPlaying
                ? 'bg-[#CCFF00]/15 border-[#CCFF00]/50 text-[#CCFF00] shadow-[#CCFF00]/15'
                : 'bg-black/60 border-white/15 text-slate-400 hover:text-white'
            }`}
            title={musicPlaying ? 'Pause Ripping Music' : 'Play Ripping Music'}
          >
            {musicPlaying ? (
              <>
                <div className="flex items-end gap-[2px] h-3.5 w-3.5">
                  <span className="w-[2.5px] bg-[#CCFF00] rounded-full eq-bar-1" />
                  <span className="w-[2.5px] bg-[#14F195] rounded-full eq-bar-2" />
                  <span className="w-[2.5px] bg-[#CCFF00] rounded-full eq-bar-3" />
                  <span className="w-[2.5px] bg-amber-300 rounded-full eq-bar-4" />
                </div>
                <span className="hidden sm:inline">LIVE TRACK</span>
              </>
            ) : (
              <>
                <Music className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">MUSIC OFF</span>
              </>
            )}
          </button>

          {(stage === 'revealing' || stage === 'summary') && !allRevealed && (
            <button
              onClick={handleRevealAll}
              className="lastpack-btn-lime flex items-center gap-1.5 text-xs font-black uppercase text-black px-4 py-2 rounded-xl shadow-lg shadow-[#CCFF00]/30 active:scale-95 cursor-pointer"
            >
              <Sparkles className="w-4 h-4 fill-current" />
              <span>Reveal All</span>
            </button>
          )}

          {/* User Coin Balance */}
          <div className="flex items-center gap-2 bg-black/65 border border-white/15 rounded-xl px-3 py-2 backdrop-blur-xl shadow-lg">
            <Coins className="w-3.5 h-3.5 text-[#CCFF00]" />
            <span className="font-mono text-xs font-black text-white">
              {userCoins.toLocaleString()}
            </span>
          </div>
        </div>
      </div>

      {/* CENTER ARENA: LUXURY OBSIDIAN RIPPING STAGE */}
      <div className="my-auto py-4 flex flex-col items-center justify-center min-h-[520px] z-10">
        {/* PHASE 1: Sealed Booster Pack with Realistic 3D Tilt & Physical Foil Tearing */}
        {(stage === 'sealed' || stage === 'tearing') && (
          <div className="flex flex-col items-center space-y-6">
            {/* Luminous Rotating Halo Behind Pack */}
            <div className="relative flex items-center justify-center">
              <div
                className="absolute w-96 h-96 rounded-full blur-3xl opacity-45 pointer-events-none animate-slow-spin"
                style={{
                  background: isSovereign
                    ? 'radial-gradient(circle, rgba(250,204,21,0.75) 0%, rgba(245,158,11,0.3) 45%, transparent 72%)'
                    : isFree
                    ? 'radial-gradient(circle, rgba(204,255,0,0.65) 0%, rgba(20,241,149,0.28) 45%, transparent 72%)'
                    : isWhale
                    ? 'radial-gradient(circle, rgba(20,241,149,0.6) 0%, rgba(56,189,248,0.3) 50%, transparent 72%)'
                    : 'radial-gradient(circle, rgba(56,189,248,0.55) 0%, rgba(168,85,247,0.3) 50%, transparent 72%)',
                }}
              />

              {/* Suspended 3D Foil Pack with Interactive Mouse Tilt */}
              <div
                onClick={handleTearFoil}
                onMouseEnter={() => setPackHovered(true)}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const rx = ((e.clientY - rect.top) / rect.height - 0.5) * -22;
                  const ry = ((e.clientX - rect.left) / rect.width - 0.5) * 22;
                  const sx = ((e.clientX - rect.left) / rect.width) * 100;
                  const sy = ((e.clientY - rect.top) / rect.height) * 100;
                  setPackTilt({ x: rx, y: ry, sx, sy });
                }}
                onMouseLeave={() => {
                  setPackHovered(false);
                  setPackTilt({ x: 0, y: 0, sx: 50, sy: 50 });
                }}
                className={`relative cursor-pointer transition-transform duration-150 perspective-1500 select-none ${
                  stage === 'sealed' ? 'hover:scale-105 active:scale-95' : 'scale-100'
                }`}
              >
                {stage === 'sealed' ? (
                  /* Pristine 3D Pack Floating in Open Space with Dual Orbital HUD Rings */
                  <div className="relative flex items-center justify-center">
                    <svg
                      viewBox="0 0 420 420"
                      className="pointer-events-none absolute w-[390px] h-[390px] sm:w-[440px] sm:h-[440px] opacity-40 orbital-hud-ring"
                      fill="none"
                    >
                      <circle
                        cx="210"
                        cy="210"
                        r="198"
                        stroke={isSovereign ? '#FACC15' : '#CCFF00'}
                        strokeOpacity="0.4"
                        strokeWidth="1.2"
                        strokeDasharray="8 12"
                      />
                      <circle cx="210" cy="12" r="3.5" fill={isSovereign ? '#FACC15' : '#CCFF00'} />
                      <circle cx="210" cy="408" r="3.5" fill="#14F195" />
                    </svg>
                    <svg
                      viewBox="0 0 340 340"
                      className="pointer-events-none absolute w-[310px] h-[310px] sm:w-[350px] sm:h-[350px] opacity-35 orbital-hud-ring-reverse"
                      fill="none"
                    >
                      <circle
                        cx="170"
                        cy="170"
                        r="158"
                        stroke="#14F195"
                        strokeOpacity="0.4"
                        strokeWidth="1"
                        strokeDasharray="28 16 4 16"
                      />
                    </svg>

                    <div
                      className="relative w-72 sm:w-80 md:w-88 h-[490px] flex flex-col items-center justify-center transition-transform duration-150 ease-out"
                      style={{
                        transform: `perspective(1100px) rotateX(${packTilt.x}deg) rotateY(${packTilt.y}deg)`,
                      }}
                    >
                    <img
                      src={packImage}
                      alt={pack.name}
                      className={`w-full h-full object-contain drop-shadow-[0_30px_70px_rgba(0,0,0,0.95)] filter brightness-105 ${
                        isStudioJpg ? 'studio-render-blend rounded-3xl scale-105' : ''
                      }`}
                    />

                    {/* Cursor-Tracked Prismatic Diffraction Layer */}
                    <div
                      className="absolute inset-6 rounded-2xl pointer-events-none transition-opacity duration-200 mix-blend-color-dodge"
                      style={{
                        opacity: packHovered ? 0.65 : 0.15,
                        background: `linear-gradient(${115 + packTilt.y * 3}deg, transparent 18%, rgba(255,255,255,0.45) ${packTilt.sx}%, rgba(250,204,21,0.4) ${Math.min(
                          95,
                          packTilt.sx + 14
                        )}%, rgba(20,241,149,0.3) ${Math.min(100, packTilt.sx + 25)}%, transparent 90%)`,
                      }}
                    />

                    {/* Interactive Top Tear Notch Strip */}
                    <div className="absolute top-6 inset-x-6 h-12 flex items-center justify-between px-4 z-30 pointer-events-none">
                      <div
                        className={`flex items-center gap-1.5 font-black text-[10px] tracking-wider uppercase px-2.5 py-1 rounded-md shadow-lg animate-pulse ${
                          isSovereign
                            ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-black shadow-amber-400/40'
                            : 'bg-[#CCFF00] text-black shadow-[#CCFF00]/40'
                        }`}
                      >
                        <span>✂ TEAR HERE</span>
                      </div>
                      <div
                        className={`flex-1 mx-3 border-b-2 border-dashed ${
                          isSovereign ? 'border-amber-300/80' : 'border-[#CCFF00]/80'
                        }`}
                      />
                      <span
                        className={`text-sm font-black animate-bounce ${
                          isSovereign ? 'text-amber-300' : 'text-[#CCFF00]'
                        }`}
                      >
                        ➔
                      </span>
                    </div>

                    {/* Elliptical Light Pedestal Underneath */}
                    <div
                      className={`absolute -bottom-6 w-64 h-8 rounded-[100%] blur-lg pointer-events-none ${
                        isSovereign ? 'bg-amber-400/35' : 'bg-[#CCFF00]/25'
                      }`}
                    />
                    </div>
                  </div>
                ) : (
                  /* PHYSICAL PACK TEARING ANIMATION SEQUENCE */
                  <div className="relative w-72 sm:w-80 md:w-88 h-[490px] anim-pack-shake perspective-1500">
                    {/* Top Severed Foil Flap Peeling Up & Away */}
                    <div className="absolute top-0 inset-x-0 h-24 z-40 jagged-tear-top anim-tear-strip overflow-hidden rounded-t-3xl shadow-2xl">
                      <img
                        src={packImage}
                        alt={pack.name}
                        className={`w-full h-[490px] object-cover object-top filter brightness-115 ${
                          isStudioJpg ? 'studio-render-blend' : ''
                        }`}
                      />
                      <div className="absolute bottom-0 inset-x-0 h-4 silver-lining opacity-90" />
                    </div>

                    {/* Brilliant Flash of Light Across Tear Seam */}
                    <div
                      className={`absolute top-16 inset-x-0 h-5 z-50 anim-foil-flash bg-gradient-to-r from-transparent via-white to-transparent pointer-events-none ${
                        isSovereign
                          ? 'shadow-[0_0_40px_rgba(250,204,21,1)]'
                          : 'shadow-[0_0_35px_rgba(204,255,0,1)]'
                      }`}
                    />

                    {/* Cards Rising Out of the Ripped Pouch */}
                    <div className="absolute inset-x-6 top-10 h-[400px] z-20 anim-cards-emerge flex items-center justify-center">
                      <div
                        className={`relative w-56 h-76 rounded-2xl shadow-2xl overflow-hidden border-2 bg-[#08090D] card-space-float ${
                          isSovereign ? 'border-amber-400/90' : 'border-[#CCFF00]/80'
                        }`}
                      >
                        <img
                          src={POKEMON_CARD_BACK}
                          alt="Emerging Cards"
                          className="w-full h-full object-cover card-img-crisp"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent flex items-end justify-center pb-4">
                          <span
                            className={`text-xs font-black uppercase tracking-wider bg-black/90 px-3 py-1 rounded-lg border shadow-lg ${
                              isSovereign
                                ? 'text-amber-300 border-amber-400/40'
                                : 'text-[#CCFF00] border-[#CCFF00]/40'
                            }`}
                          >
                            Drawing Cards From Vault...
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Ripped Foil Pouch Body (Lower Half) */}
                    <div className="absolute inset-0 z-30 jagged-tear-body anim-tear-body overflow-hidden rounded-b-3xl shadow-2xl">
                      <img
                        src={packImage}
                        alt={pack.name}
                        className={`w-full h-full object-contain filter brightness-95 ${
                          isStudioJpg ? 'studio-render-blend' : ''
                        }`}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Instruction Callout */}
            {stage === 'sealed' ? (
              <button
                onClick={handleTearFoil}
                className={`flex items-center gap-2.5 font-black uppercase px-10 py-4 rounded-xl transition-all active:scale-95 text-sm cursor-pointer ${
                  isSovereign
                    ? 'sovereign-btn-gold'
                    : 'lastpack-btn-lime text-black shadow-2xl shadow-[#CCFF00]/40'
                }`}
              >
                {isSovereign ? (
                  <Crown className="w-5 h-5 fill-current" />
                ) : (
                  <Sparkles className="w-5 h-5 fill-current" />
                )}
                <span>TEAR PACK FOIL OPEN</span>
              </button>
            ) : (
              <div className="flex items-center gap-2.5 text-xs font-bold text-[#CCFF00] bg-black/75 px-6 py-3 rounded-2xl border border-[#CCFF00]/40 backdrop-blur-xl shadow-xl">
                <span className="animate-spin text-base">⚡</span>
                <span>Ripping sealed foil &amp; unlocking vault pulls...</span>
              </div>
            )}
          </div>
        )}

        {/* PHASE 2 & 3: Revealed or Peeling Cards in the Obsidian Arena */}
        {(stage === 'revealing' || stage === 'summary') && (
          <div className="w-full space-y-6">
            {/* Quick Action Helper Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-2">
              <span className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#CCFF00]" />
                <span>{cards.length} Cards Pulled · Click any card to flip or inspect</span>
              </span>

              {!allRevealed && (
                <button
                  onClick={handleRevealAll}
                  className="lastpack-btn-lime text-black text-xs font-black uppercase px-4 py-1.5 rounded-lg shadow-md cursor-pointer flex items-center gap-1.5"
                >
                  <Zap className="w-3.5 h-3.5 fill-current" />
                  <span>Reveal All ({cards.filter((c) => !c.isFlipped).length} hidden)</span>
                </button>
              )}
            </div>

            {/* OPEN ZERO-G CARDS GRID */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5 md:gap-6 justify-center items-start">
              {cards.map((item, idx) => {
                const price = item.card.tcgplayer?.marketPrice || 1;
                const isMythic = price >= 1000;
                const isSecret =
                  isMythic ||
                  item.card.rarity === 'Special Illustration Rare' ||
                  item.card.rarity === 'Hyper Rare / Gold' ||
                  item.card.rarity === 'Secret Rare';
                const isHolo =
                  item.card.rarity === 'Rare Holo' ||
                  item.card.rarity === 'Illustration Rare' ||
                  item.card.rarity === 'Double Rare';
                const tilt = cardTilts[idx] || { x: 0, y: 0, sx: 50, sy: 50 };

                return (
                  <div
                    key={item.id}
                    className="flex flex-col items-center space-y-3 group"
                    onMouseLeave={() => {
                      setCardTilts((prev) => ({
                        ...prev,
                        [idx]: { x: 0, y: 0, sx: 50, sy: 50 },
                      }));
                    }}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = ((e.clientY - rect.top) / rect.height - 0.5) * -20;
                      const y = ((e.clientX - rect.left) / rect.width - 0.5) * 20;
                      const sx = ((e.clientX - rect.left) / rect.width) * 100;
                      const sy = ((e.clientY - rect.top) / rect.height) * 100;
                      setCardTilts((prev) => ({ ...prev, [idx]: { x, y, sx, sy } }));
                    }}
                  >
                    {/* Free-Floating 3D Card */}
                    <div
                      onClick={() => handleFlipCard(idx)}
                      className="relative w-40 sm:w-44 md:w-52 h-58 sm:h-64 md:h-74 cursor-pointer perspective-1500 select-none"
                    >
                      <div
                        className={`w-full h-full rounded-2xl transition-all duration-500 preserve-3d shadow-2xl relative ${
                          item.isFlipped ? 'rotate-y-180' : 'hover:-translate-y-2'
                        } ${item.isSold ? 'opacity-30 grayscale' : ''} ${
                          isSecret && item.isFlipped ? 'sir-grail-aura' : ''
                        }`}
                        style={{
                          transform: item.isFlipped
                            ? `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${180 + tilt.y}deg) scale3d(1.03, 1.03, 1.03)`
                            : `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                        }}
                      >
                        {/* FRONT FACE: Authentic Card Back */}
                        <div className="absolute inset-0 w-full h-full rounded-2xl overflow-hidden border border-white/20 backface-hidden bg-[#08090D] shadow-2xl">
                          <img
                            src={POKEMON_CARD_BACK}
                            alt="Card Back"
                            className="w-full h-full object-cover card-img-crisp"
                            referrerPolicy="no-referrer"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent flex items-end justify-center pb-4">
                            <span className="lastpack-btn-lime text-black font-black text-[10px] uppercase px-3 py-1 rounded-md shadow-lg tracking-wider">
                              Click to Flip
                            </span>
                          </div>
                        </div>

                        {/* BACK FACE: High-Definition Card Art + Dynamic Cursor Glare */}
                        <div
                          className={`absolute inset-0 w-full h-full rounded-2xl overflow-hidden border backface-hidden rotate-y-180 bg-[#08090D] shadow-2xl ${
                            isMythic ? 'border-amber-300/80' : 'border-white/25'
                          }`}
                        >
                          {(isSecret || isHolo) && <div className="holographic-specular" />}
                          <div
                            className="absolute inset-0 pointer-events-none mix-blend-overlay z-20"
                            style={{
                              background: `radial-gradient(circle at ${tilt.sx}% ${tilt.sy}%, rgba(255,255,255,0.45) 0%, transparent 60%)`,
                            }}
                          />

                          <img
                            src={
                              item.card.images.large || item.card.images.small || POKEMON_CARD_BACK
                            }
                            alt={item.card.name}
                            className="w-full h-full object-cover card-img-crisp"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src = item.card.images.small || POKEMON_CARD_BACK;
                            }}
                          />

                          {/* Sold Overlay */}
                          {item.isSold && (
                            <div className="absolute inset-0 bg-black/85 z-30 flex flex-col items-center justify-center p-2 text-center">
                              <CheckCircle className="w-8 h-8 text-[#CCFF00] mb-1.5" />
                              <span className="text-xs font-black text-[#CCFF00] uppercase">
                                Sold +{item.card.coinSellValue.toLocaleString()} Coins
                              </span>
                            </div>
                          )}

                          {/* Stashed Overlay Badge */}
                          {item.isStashed && !item.isSold && (
                            <div className="absolute top-2 right-2 z-30 px-2 py-0.5 rounded-full bg-[#14F195] text-black font-black text-[9px] uppercase shadow-md flex items-center gap-1">
                              <Package className="w-3 h-3" />
                              <span>Stashed</span>
                            </div>
                          )}

                          {/* Secret Rare / Mythic Grail Glowing Banner */}
                          {isSecret && !item.isSold && (
                            <div
                              className={`absolute top-2 left-2 z-30 px-2 py-0.5 rounded-full font-black text-[9px] uppercase shadow-md flex items-center gap-1 ${
                                isMythic
                                  ? 'bg-gradient-to-r from-amber-400 to-yellow-300 text-black'
                                  : 'bg-[#CCFF00] text-black'
                              }`}
                            >
                              <Crown className="w-3 h-3 fill-current" />
                              <span>{isMythic ? 'SOVEREIGN GRAIL' : 'SIR HIT'}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Card Metadata & Direct Actions */}
                    {item.isFlipped ? (
                      <div className="w-full space-y-2 text-center px-1">
                        <div>
                          <span className="text-xs font-black text-white truncate max-w-[180px] block mx-auto drop-shadow">
                            {item.card.name}
                          </span>
                          <span
                            className={`text-[11px] font-mono font-black block ${
                              isMythic ? 'text-amber-300' : 'text-[#CCFF00]'
                            }`}
                          >
                            $
                            {price.toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{' '}
                            USD
                          </span>
                        </div>

                        {!item.isSold ? (
                          <div className="flex flex-col gap-1.5 pt-1 w-full max-w-[205px] mx-auto">
                            <div className="flex items-center gap-1.5 w-full">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSellSingleCard(idx);
                                }}
                                title="Instant 100% PokéCoin sell-back"
                                className="flex-1 py-1.5 px-2 rounded-lg text-[10px] font-black uppercase bg-[#141724] hover:bg-[#CCFF00] hover:text-black text-[#CCFF00] border border-[#CCFF00]/40 transition-all active:scale-95 cursor-pointer shadow-md flex items-center justify-center gap-1 truncate"
                              >
                                <span className="truncate">
                                  Sell +
                                  {item.card.coinSellValue >= 1000000
                                    ? `${(item.card.coinSellValue / 1000000).toFixed(1)}M`
                                    : item.card.coinSellValue.toLocaleString()}
                                </span>
                              </button>

                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStashSingleCard(idx);
                                }}
                                title="Keep safely in your digital Vault"
                                className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-black uppercase transition-all active:scale-95 cursor-pointer border flex items-center justify-center gap-1 shadow-md ${
                                  item.isStashed
                                    ? 'bg-[#14F195]/20 text-[#14F195] border-[#14F195]/60 font-extrabold'
                                    : 'bg-black/65 hover:bg-emerald-950/40 text-white hover:text-[#14F195] border-white/20'
                                }`}
                              >
                                <Package className="w-3 h-3 shrink-0" />
                                <span>{item.isStashed ? 'Stashed' : 'Vault'}</span>
                              </button>

                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onInspectCard(item.card);
                                }}
                                title="Inspect card in 3D"
                                className="p-1.5 rounded-lg bg-black/65 text-slate-400 hover:text-white border border-white/15 cursor-pointer hover:bg-white/10 transition-colors shrink-0"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="py-1 px-2 rounded-lg bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[10px] font-mono text-[#CCFF00] font-black block">
                            ✓ Sold +{item.card.coinSellValue.toLocaleString()} Coins
                          </div>
                        )}
                      </div>
                    ) : (
                      <button
                        onClick={() => handleFlipCard(idx)}
                        className="text-[10px] font-bold text-slate-400 hover:text-white transition-colors cursor-pointer"
                      >
                        Click to Reveal ➔
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* FLOATING BOTTOM OBSIDIAN ACTION BAR */}
      {(stage === 'revealing' || stage === 'summary') && (
        <div className="sticky bottom-0 obsidian-panel p-4 rounded-2xl flex flex-wrap items-center justify-between gap-4 z-30">
          {/* Rip Statistics */}
          <div className="flex items-center gap-5 text-xs font-mono">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-sans font-bold">
                Total Pulled Value
              </span>
              <span className="font-mono text-white font-black text-sm sm:text-base">
                $
                {totalMarketUsd.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}{' '}
                USD
              </span>
            </div>

            <div className="h-7 w-[1px] bg-white/15" />

            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-sans font-bold">
                Instant Coin Sell-Back
              </span>
              <span className="font-mono text-[#CCFF00] font-black text-sm sm:text-base">
                +{totalUnsoldCoins.toLocaleString()} Coins
              </span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-2.5">
            {unsoldCards.length > 0 && (
              <button
                onClick={handleSellAllUnsold}
                title="Instant 100% sell-back to PokéCoins balance"
                className="flex items-center gap-2 text-xs font-black uppercase bg-[#141724] hover:bg-[#CCFF00] hover:text-black text-[#CCFF00] border border-[#CCFF00]/40 px-4 py-2.5 rounded-xl transition-all active:scale-95 cursor-pointer shadow-lg"
              >
                <Coins className="w-4 h-4 fill-current" />
                <span>Sell Back All (+{totalUnsoldCoins.toLocaleString()})</span>
              </button>
            )}

            <button
              onClick={handleKeepAllUnsold}
              className="flex items-center gap-2 text-xs font-black uppercase bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-white px-4 py-2.5 rounded-xl transition-colors cursor-pointer shadow-lg"
            >
              <Package className="w-4 h-4 text-[#14F195]" />
              <span>Keep in Vault ({unsoldCards.length})</span>
            </button>

            {!isFree &&
              (userCoins < pack.costCoins * packCount ? (
                <button
                  onClick={() => onOpenCoinStore('slide-over')}
                  className="lastpack-btn-lime flex items-center gap-1.5 text-xs font-black uppercase px-5 py-2.5 rounded-xl shadow-lg active:scale-95 transition-all cursor-pointer"
                >
                  <Coins className="w-4 h-4 fill-current" />
                  <span>+ Deposit SOL</span>
                </button>
              ) : (
                <button
                  onClick={handleRipAgainClick}
                  className={`flex items-center gap-1.5 text-xs font-black uppercase px-5 py-2.5 rounded-xl shadow-lg active:scale-95 transition-all cursor-pointer ${
                    isSovereign ? 'sovereign-btn-gold' : 'lastpack-btn-lime'
                  }`}
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Rip Again ({(pack.costCoins * packCount).toLocaleString()} Coins)</span>
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
};
