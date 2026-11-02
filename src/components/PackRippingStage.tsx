import React, { useState, useEffect, useRef } from 'react';
import { BoosterPack, PokemonCard } from '../types/pokemon';
import { simulatePackRip, POKEMON_CARD_BACK } from '../services/pokemonTcgApi';
import { Sparkles, ArrowLeft, RefreshCw, Layers, Coins, Eye, CheckCircle, Flame, Zap, Package, EyeOff, Crown } from 'lucide-react';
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
  const [packTilt, setPackTilt] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [hoveredCardIdx, setHoveredCardIdx] = useState<number | null>(null);
  const [cardTilts, setCardTilts] = useState<Record<number, { x: number; y: number }>>({});
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const isFree = pack.costCoins === 0 || pack.id === 'welcome-starter-booster';

  // Fallback high-res pack image
  const packImage = pack.customPackImage || (
    pack.costCoins === 0
      ? '/packs/pack-free-welcome.png'
      : pack.costCoins >= 500000
      ? '/packs/pack-whale-2500.png'
      : pack.costCoins >= 50000
      ? '/packs/pack-blue-supernova.png'
      : pack.costCoins >= 25000
      ? '/packs/pack-green-emerald.png'
      : '/packs/pack-purple-explorer.png'
  );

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

  // Handle foil tearing with realistic cinematic pacing
  const handleTearFoil = () => {
    if (stage !== 'sealed') return;

    sound.playFoilTear();
    setStage('tearing');

    // Suspenseful 1.4s foil tear & cards rising out sequence
    setTimeout(() => {
      setStage('revealing');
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
      const isSecret =
        card.rarity === 'Special Illustration Rare' ||
        card.rarity === 'Hyper Rare / Gold' ||
        card.rarity === 'Secret Rare' ||
        card.rarity === 'Illustration Rare';
      const isRare = card.rarity === 'Rare Holo' || card.rarity === 'Double Rare';

      if (isSecret) {
        sound.playJackpot();
        triggerConfetti();
      } else if (isRare) {
        sound.playHoloReveal();
      } else {
        sound.playCardFlip();
      }

      return next;
    });
  };

  // Reveal all cards with suspenseful cinematic pacing (mimics real pack opening)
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
      }, (seq + 1) * 750);
    });
  };

  // Sell individual card back for 100% coins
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
    sound.playCardSlide();
  };

  // Confetti Particle Simulation
  const triggerConfetti = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const particles: Array<{
      x: number;
      y: number;
      vx: number;
      vy: number;
      color: string;
      size: number;
      rotation: number;
      vr: number;
      alpha: number;
    }> = [];

    const colors = ['#CCFF00', '#FFD700', '#00F0FF', '#FF007F', '#38BDF8', '#FFFFFF'];

    for (let i = 0; i < 120; i++) {
      particles.push({
        x: canvas.width / 2 + (Math.random() * 320 - 160),
        y: canvas.height / 2 - 100,
        vx: (Math.random() - 0.5) * 20,
        vy: (Math.random() - 0.8) * 20,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 9 + 4,
        rotation: Math.random() * 360,
        vr: (Math.random() - 0.5) * 14,
        alpha: 1,
      });
    }

    let animationFrame: number;
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      let alive = false;

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.38;
        p.rotation += p.vr;
        p.alpha -= 0.012;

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
        animationFrame = requestAnimationFrame(render);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    };

    render();
  };

  const unsoldCards = cards.filter((c) => !c.isSold);
  const totalUnsoldCoins = unsoldCards.reduce((sum, c) => sum + c.card.coinSellValue, 0);
  const totalMarketUsd = cards.reduce((sum, c) => sum + (c.card.tcgplayer?.marketPrice || 1), 0);
  const allRevealed = cards.every((c) => c.isFlipped);

  return (
    <div className="relative min-h-[92vh] flex flex-col justify-between max-w-7xl mx-auto px-4 sm:px-6 md:px-8 py-3 select-none space-arena-bg cosmic-nebula overflow-hidden">
      {/* Confetti Canvas */}
      <canvas ref={canvasRef} className="fixed inset-0 pointer-events-none z-50 w-full h-full" />

      {/* Floating Top Bar (Borderless & Clean) */}
      <div className="flex items-center justify-between gap-4 py-3 z-30">
        <button
          onClick={handleKeepAllUnsold}
          className="flex items-center gap-2 text-xs font-black uppercase text-slate-300 hover:text-white transition-all px-4 py-2 rounded-xl bg-black/40 hover:bg-black/70 backdrop-blur-md border border-white/10 cursor-pointer shadow-lg"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit Stage</span>
        </button>

        <div className="text-center">
          <div className="flex items-center justify-center gap-2">
            <span className="text-sm md:text-lg font-black text-white uppercase tracking-tight drop-shadow">
              {pack.name}
            </span>
            {isFree ? (
              <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-[#CCFF00] text-black shadow-md shadow-[#CCFF00]/30 animate-pulse">
                100% FREE STARTER
              </span>
            ) : (
              <span className="text-[#CCFF00] font-mono text-xs font-bold">({packCount}x Pack)</span>
            )}
          </div>
          <p className="text-[11px] text-slate-400 font-medium">
            {stage === 'sealed'
              ? 'Click the foil pack or button below to tear open'
              : 'Click cards to flip and discover your pulls'}
          </p>
        </div>

        {/* Right side controls: Reveal All + Coin Pill */}
        <div className="flex items-center gap-3">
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
          <div className="flex items-center gap-2 bg-black/50 border border-white/10 rounded-xl px-3 py-1.5 backdrop-blur-md shadow-lg">
            <Coins className="w-3.5 h-3.5 text-[#CCFF00]" />
            <span className="font-mono text-xs font-black text-white">{userCoins.toLocaleString()}</span>
          </div>
        </div>
      </div>

      {/* CENTER ARENA: OPEN COSMIC SPACE (NO BOXED-IN BORDERS) */}
      <div className="my-auto py-4 flex flex-col items-center justify-center min-h-[520px] z-10">
        {/* PHASE 1: Sealed Booster Pack with Realistic 3D Tilt & Physical Foil Tearing */}
        {(stage === 'sealed' || stage === 'tearing') && (
          <div className="flex flex-col items-center space-y-6">
            {/* Luminous Ambient Halo Behind Pack */}
            <div className="relative flex items-center justify-center">
              <div
                className="absolute w-88 h-88 rounded-full blur-3xl opacity-35 pointer-events-none"
                style={{
                  background: isFree
                    ? 'radial-gradient(circle, #CCFF00 0%, transparent 70%)'
                    : 'radial-gradient(circle, #38BDF8 0%, #A855F7 50%, transparent 70%)',
                }}
              />

              {/* Suspended 3D Foil Pack with Interactive Mouse Tilt */}
              <div
                onClick={handleTearFoil}
                onMouseMove={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = ((e.clientY - rect.top) / rect.height - 0.5) * -20;
                  const y = ((e.clientX - rect.left) / rect.width - 0.5) * 20;
                  setPackTilt({ x, y });
                }}
                onMouseLeave={() => setPackTilt({ x: 0, y: 0 })}
                className={`relative cursor-pointer transition-transform duration-150 perspective-1500 select-none ${
                  stage === 'sealed' ? 'hover:scale-105 active:scale-95' : 'scale-100'
                }`}
              >
                {stage === 'sealed' ? (
                  /* Pristine 3D Pack Floating in Open Space */
                  <div
                    className="relative w-72 sm:w-80 md:w-88 h-[490px] flex flex-col items-center justify-center"
                    style={{
                      transform: `perspective(1000px) rotateX(${packTilt.x}deg) rotateY(${packTilt.y}deg)`,
                    }}
                  >
                    <img
                      src={packImage}
                      alt={pack.name}
                      className="w-full h-full object-contain drop-shadow-[0_25px_60px_rgba(0,0,0,0.95)] filter brightness-105"
                    />

                    {/* Interactive Top Tear Notch Strip */}
                    <div className="absolute top-4 inset-x-4 h-12 flex items-center justify-between px-4 z-30 pointer-events-none">
                      <div className="flex items-center gap-1.5 bg-[#CCFF00] text-black font-black text-[10px] tracking-wider uppercase px-2.5 py-1 rounded-md shadow-lg shadow-[#CCFF00]/40 animate-pulse">
                        <span>✂ TEAR HERE</span>
                      </div>
                      <div className="flex-1 mx-3 border-b-2 border-dashed border-[#CCFF00]/80" />
                      <span className="text-[#CCFF00] text-sm font-black animate-bounce">➔</span>
                    </div>

                    {/* Elliptical Light Pedestal Underneath */}
                    <div className="absolute -bottom-6 w-60 h-8 rounded-[100%] bg-[#CCFF00]/25 blur-lg pointer-events-none" />
                  </div>
                ) : (
                  /* PHYSICAL PACK TEARING ANIMATION SEQUENCE */
                  <div className="relative w-72 sm:w-80 md:w-88 h-[490px] anim-pack-shake perspective-1500">
                    {/* Top Severed Foil Flap Peeling Up & Away */}
                    <div className="absolute top-0 inset-x-0 h-24 z-40 jagged-tear-top anim-tear-strip overflow-hidden rounded-t-3xl shadow-2xl">
                      <img
                        src={packImage}
                        alt={pack.name}
                        className="w-full h-[490px] object-cover object-top filter brightness-115"
                      />
                      <div className="absolute bottom-0 inset-x-0 h-4 silver-lining opacity-90" />
                    </div>

                    {/* Brilliant Flash of Light Across Tear Seam */}
                    <div className="absolute top-16 inset-x-0 h-5 z-50 anim-foil-flash bg-gradient-to-r from-transparent via-white to-transparent pointer-events-none shadow-[0_0_30px_rgba(204,255,0,1)]" />

                    {/* Cards Rising Out of the Ripped Pouch Into Orbit */}
                    <div className="absolute inset-x-6 top-10 h-[400px] z-20 anim-cards-emerge flex items-center justify-center">
                      <div className="relative w-56 h-76 rounded-2xl shadow-2xl overflow-hidden border-2 border-[#CCFF00]/80 bg-[#08090D] card-space-float">
                        <img
                          src={POKEMON_CARD_BACK}
                          alt="Emerging Cards"
                          className="w-full h-full object-cover card-img-crisp"
                          referrerPolicy="no-referrer"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-transparent to-transparent flex items-end justify-center pb-4">
                          <span className="text-xs font-black text-[#CCFF00] uppercase tracking-wider bg-black/90 px-3 py-1 rounded-lg border border-[#CCFF00]/40 shadow-lg">
                            Drawing Cards Into Orbit...
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Ripped Foil Pouch Body (Lower Half) */}
                    <div className="absolute inset-0 z-30 jagged-tear-body anim-tear-body overflow-hidden rounded-b-3xl shadow-2xl">
                      <img
                        src={packImage}
                        alt={pack.name}
                        className="w-full h-full object-contain filter brightness-95"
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
                className="lastpack-btn-lime flex items-center gap-2.5 text-black font-black uppercase px-10 py-4 rounded-xl shadow-2xl shadow-[#CCFF00]/40 transition-all active:scale-95 text-sm cursor-pointer"
              >
                <Sparkles className="w-5 h-5 fill-current" />
                <span>TEAR PACK FOIL OPEN</span>
              </button>
            ) : (
              <div className="flex items-center gap-2.5 text-xs font-bold text-[#CCFF00] bg-black/60 px-6 py-3 rounded-2xl border border-[#CCFF00]/40 backdrop-blur-md shadow-xl">
                <span className="animate-spin text-base">⚡</span>
                <span>Ripping foil wrapper & drawing cards into space...</span>
              </div>
            )}
          </div>
        )}

        {/* PHASE 2 & 3: Revealed or Peeling Cards in the Open Cosmic Space (NO BOXED-IN EDGES) */}
        {(stage === 'revealing' || stage === 'summary') && (
          <div className="w-full space-y-6">
            {/* Quick Action Helper Banner */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-2">
              <span className="text-xs font-black uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#CCFF00]" />
                <span>{cards.length} Cards Pulled · Click any card to flip or use actions below</span>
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

            {/* OPEN ZERO-G CARDS FAN & GRID (FREE FLOATING) */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5 md:gap-6 justify-center items-start">
              {cards.map((item, idx) => {
                const isSecret =
                  item.card.rarity === 'Special Illustration Rare' ||
                  item.card.rarity === 'Hyper Rare / Gold' ||
                  item.card.rarity === 'Secret Rare';
                const isHolo =
                  item.card.rarity === 'Rare Holo' ||
                  item.card.rarity === 'Illustration Rare' ||
                  item.card.rarity === 'Double Rare';
                const tilt = cardTilts[idx] || { x: 0, y: 0 };

                return (
                  <div
                    key={item.id}
                    className="flex flex-col items-center space-y-3 group"
                    onMouseEnter={() => setHoveredCardIdx(idx)}
                    onMouseLeave={() => {
                      setHoveredCardIdx(null);
                      setCardTilts((prev) => ({ ...prev, [idx]: { x: 0, y: 0 } }));
                    }}
                    onMouseMove={(e) => {
                      const rect = e.currentTarget.getBoundingClientRect();
                      const x = ((e.clientY - rect.top) / rect.height - 0.5) * -20;
                      const y = ((e.clientX - rect.left) / rect.width - 0.5) * 20;
                      setCardTilts((prev) => ({ ...prev, [idx]: { x, y } }));
                    }}
                  >
                    {/* The Free-Floating 3D Card (No Heavy Outer Boxes) */}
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
                        {/* FRONT FACE: Authentic Pokémon Card Back */}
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

                        {/* BACK FACE: Real High-Definition Pokémon Card Art (Edge-to-Edge) */}
                        <div className="absolute inset-0 w-full h-full rounded-2xl overflow-hidden border border-white/25 backface-hidden rotate-y-180 bg-[#08090D] shadow-2xl">
                          {/* Holographic Specular Reflection */}
                          {(isSecret || isHolo) && <div className="holographic-specular" />}

                          <img
                            src={item.card.images.large || item.card.images.small || POKEMON_CARD_BACK}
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
                                Sold for +{item.card.coinSellValue.toLocaleString()} Coins
                              </span>
                            </div>
                          )}

                          {/* Stashed Overlay Badge */}
                          {item.isStashed && !item.isSold && (
                            <div className="absolute top-2 right-2 z-30 px-2 py-0.5 rounded-full bg-emerald-500 text-black font-black text-[9px] uppercase shadow-md flex items-center gap-1">
                              <Package className="w-3 h-3" />
                              <span>Stashed</span>
                            </div>
                          )}

                          {/* Secret Rare Glowing Banner */}
                          {isSecret && !item.isSold && (
                            <div className="absolute top-2 left-2 z-30 px-2 py-0.5 rounded-full bg-[#CCFF00] text-black font-black text-[9px] uppercase shadow-md flex items-center gap-1">
                              <Crown className="w-3 h-3 fill-current" />
                              <span>SIR HIT</span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Card Metadata & Direct Action Buttons (Visible When Flipped) */}
                    {item.isFlipped ? (
                      <div className="w-full space-y-2 text-center px-1">
                        <div>
                          <span className="text-xs font-black text-white truncate max-w-[170px] block mx-auto drop-shadow">
                            {item.card.name}
                          </span>
                          <span className="text-[11px] font-mono text-[#CCFF00] font-black block">
                            ${item.card.tcgplayer?.marketPrice?.toFixed(2) || '1.00'} USD
                          </span>
                        </div>

                        {/* DIRECT ACTIONS: SELL BACK OR STASH IT */}
                        {!item.isSold ? (
                          <div className="flex flex-col gap-1.5 pt-1 w-full max-w-[200px] mx-auto">
                            <div className="flex items-center gap-1.5 w-full">
                              {/* Option 1: Sell Back */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleSellSingleCard(idx);
                                }}
                                title="Sell back card for 100% coins to balance"
                                className="flex-1 py-1.5 px-2 rounded-lg text-[10px] font-black uppercase bg-[#181B26] hover:bg-[#CCFF00] hover:text-black text-[#CCFF00] border border-[#CCFF00]/40 transition-all active:scale-95 cursor-pointer shadow-md flex items-center justify-center gap-1"
                              >
                                <span>💰 Sell +{item.card.coinSellValue}</span>
                              </button>

                              {/* Option 2: Stash in Vault */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStashSingleCard(idx);
                                }}
                                title="Keep and stash safely in Vault"
                                className={`flex-1 py-1.5 px-2 rounded-lg text-[10px] font-black uppercase transition-all active:scale-95 cursor-pointer border flex items-center justify-center gap-1 shadow-md ${
                                  item.isStashed
                                    ? 'bg-emerald-500/25 text-emerald-300 border-emerald-400 font-extrabold'
                                    : 'bg-black/60 hover:bg-emerald-950/40 text-white hover:text-emerald-300 border-white/20'
                                }`}
                              >
                                <Package className="w-3 h-3" />
                                <span>{item.isStashed ? '✓ Stashed' : '📦 Stash It'}</span>
                              </button>

                              {/* Inspect */}
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onInspectCard(item.card);
                                }}
                                title="Inspect card in 3D"
                                className="p-1.5 rounded-lg bg-black/60 text-slate-400 hover:text-white border border-white/15 cursor-pointer hover:bg-white/10 transition-colors shrink-0"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="py-1 px-2 rounded-lg bg-[#CCFF00]/10 border border-[#CCFF00]/30 text-[10px] font-mono text-[#CCFF00] font-black block">
                            ✓ Sold for +{item.card.coinSellValue.toLocaleString()} Coins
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

      {/* FLOATING BOTTOM ACTION BAR (CLEAN, NO RESTRICTIVE BORDERS) */}
      {(stage === 'revealing' || stage === 'summary') && (
        <div className="sticky bottom-0 bg-black/85 backdrop-blur-xl p-4 rounded-2xl border border-white/10 shadow-2xl flex flex-wrap items-center justify-between gap-4 z-30">
          {/* Rip Statistics */}
          <div className="flex items-center gap-5 text-xs font-mono">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-sans font-bold">
                Total Pulled Value
              </span>
              <span className="font-mono text-white font-black text-sm">
                ${totalMarketUsd.toFixed(2)} USD
              </span>
            </div>

            <div className="h-6 w-[1px] bg-white/15" />

            <div>
              <span className="text-slate-400 block text-[10px] uppercase font-sans font-bold">
                Available Sellback
              </span>
              <span className="font-mono text-[#CCFF00] font-black text-sm">
                +{totalUnsoldCoins.toLocaleString()} Coins
              </span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-3">
            {/* 100% Sell Back All Option */}
            {unsoldCards.length > 0 && (
              <button
                onClick={handleSellAllUnsold}
                title="100% instant sell-back all pulled cards to coin balance"
                className="flex items-center gap-2 text-xs font-black uppercase bg-[#1A1D2B] hover:bg-[#CCFF00] hover:text-black text-[#CCFF00] border border-[#CCFF00]/40 px-5 py-2.5 rounded-xl transition-all active:scale-95 cursor-pointer shadow-lg"
              >
                <Coins className="w-4 h-4 fill-current" />
                <span>100% Sell Back All (+{totalUnsoldCoins.toLocaleString()} Coins)</span>
              </button>
            )}

            {/* Stash All in Vault Option */}
            <button
              onClick={handleKeepAllUnsold}
              className="flex items-center gap-2 text-xs font-black uppercase bg-[#12141D] hover:bg-[#1A1E2B] border border-white/20 text-white px-5 py-2.5 rounded-xl transition-colors cursor-pointer shadow-lg"
            >
              <Package className="w-4 h-4 text-slate-300" />
              <span>Stash All in Vault ({cards.filter((c) => !c.isSold).length} Cards)</span>
            </button>

            {/* Rip Again / Next Action */}
            {!isFree && (
              userCoins < pack.costCoins * packCount ? (
                <button
                  onClick={() => onOpenCoinStore('slide-over')}
                  className="lastpack-btn-lime flex items-center gap-1.5 text-xs font-black uppercase px-5 py-2.5 rounded-xl shadow-lg active:scale-95 transition-all cursor-pointer"
                >
                  <Coins className="w-4 h-4 fill-current" />
                  <span>+ Deposit Coins</span>
                </button>
              ) : (
                <button
                  onClick={handleRipAgainClick}
                  className="lastpack-btn-lime flex items-center gap-1.5 text-xs font-black uppercase px-5 py-2.5 rounded-xl shadow-lg active:scale-95 transition-all cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>Rip Again ({(pack.costCoins * packCount).toLocaleString()} Coins)</span>
                </button>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
};
