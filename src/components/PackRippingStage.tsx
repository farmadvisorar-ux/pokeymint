import React, { useState, useEffect, useRef } from 'react';
import { BoosterPack, PokemonCard } from '../types/pokemon';
import { simulatePackRip, POKEMON_CARD_BACK } from '../services/pokemonTcgApi';
import { Sparkles, ArrowLeft, RefreshCw, Layers, Coins, Eye, CheckCircle, Flame } from 'lucide-react';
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
  const [activeCardIndex, setActiveCardIndex] = useState<number>(0);
  const [isTorn, setIsTorn] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Initialize ripped cards
  useEffect(() => {
    let generatedCards: PokemonCard[] = [];
    for (let i = 0; i < packCount; i++) {
      generatedCards = [...generatedCards, ...simulatePackRip(pack)];
    }

    setCards(
      generatedCards.map((c, idx) => ({
        id: `${c.id}-${idx}-${Date.now()}`,
        card: c,
        isFlipped: false,
        isSold: false,
      }))
    );
  }, [pack, packCount]);

  // Handle foil tearing
  const handleTearFoil = () => {
    if (stage !== 'sealed') return;

    sound.playFoilTear();
    setStage('tearing');
    setIsTorn(true);

    setTimeout(() => {
      setStage('revealing');
      sound.playCardSlide();
    }, 950);
  };

  // Flip an individual card
  const handleFlipCard = (index: number) => {
    if (cards[index].isFlipped) return;

    const card = cards[index].card;
    const isRare = card.rarity === 'Rare Holo';
    const isUltraOrSecret =
      card.rarity === 'Special Illustration Rare' ||
      card.rarity === 'Hyper Rare / Gold' ||
      card.rarity === 'Secret Rare' ||
      card.rarity === 'Illustration Rare' ||
      card.rarity === 'Double Rare';

    if (isUltraOrSecret) {
      sound.playJackpot();
      triggerConfetti();
    } else if (isRare) {
      sound.playHoloReveal();
    } else {
      sound.playCardFlip();
    }

    setCards((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], isFlipped: true };
      return next;
    });

    if (index < cards.length - 1) {
      setActiveCardIndex(index + 1);
    } else {
      // All cards flipped, advance to summary
      setTimeout(() => setStage('summary'), 800);
    }
  };

  // Reveal all cards at once
  const handleRevealAll = () => {
    let hasBigHit = false;

    cards.forEach((item) => {
      if (
        item.card.rarity === 'Special Illustration Rare' ||
        item.card.rarity === 'Hyper Rare / Gold' ||
        item.card.rarity === 'Secret Rare'
      ) {
        hasBigHit = true;
      }
    });

    if (hasBigHit) {
      sound.playJackpot();
      triggerConfetti();
    } else {
      sound.playHoloReveal();
    }

    setCards((prev) => prev.map((c) => ({ ...c, isFlipped: true })));
    setStage('summary');
  };

  // Instant sell single card for coins
  const handleSellSingleCard = (index: number) => {
    const target = cards[index];
    if (target.isSold) return;

    sound.playCoins();
    onSellCards([target.card], target.card.coinSellValue);

    setCards((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], isSold: true };
      return next;
    });
  };

  // Sell all unsold cards for coins
  const handleSellAllUnsold = () => {
    const unsold = cards.filter((c) => !c.isSold);
    if (unsold.length === 0) return;

    const totalCoins = unsold.reduce((sum, c) => sum + c.card.coinSellValue, 0);
    sound.playCoins();
    onSellCards(
      unsold.map((c) => c.card),
      totalCoins
    );

    setCards((prev) => prev.map((c) => ({ ...c, isSold: true })));
  };

  // Keep all unsold cards in digital vault
  const handleKeepAllUnsold = () => {
    const unsold = cards.filter((c) => !c.isSold);
    if (unsold.length > 0) {
      sound.playCardSlide();
      onKeepCards(unsold.map((c) => c.card));
    }
    onBack();
  };

  // Rip another pack of the same immediately
  const handleRipAgainClick = () => {
    const totalCost = pack.costCoins * packCount;
    if (userCoins < totalCost) {
      onOpenCoinStore();
      return;
    }

    // Auto-save unsold cards from previous rip to vault
    const unsold = cards.filter((c) => !c.isSold);
    if (unsold.length > 0) {
      onKeepCards(unsold.map((c) => c.card));
    }

    // Call parent to deduct coins and log stats
    onRipAgain(pack, packCount);

    // Immediately generate new batch of cards
    let generatedCards: PokemonCard[] = [];
    for (let i = 0; i < packCount; i++) {
      generatedCards = [...generatedCards, ...simulatePackRip(pack)];
    }

    setCards(
      generatedCards.map((c, idx) => ({
        id: `${c.id}-${idx}-${Date.now()}`,
        card: c,
        isFlipped: false,
        isSold: false,
      }))
    );

    // Reset foil state so user can immediately tear the next pack
    setStage('sealed');
    setIsTorn(false);
    setActiveCardIndex(0);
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

    const colors = ['#f59e0b', '#ec4899', '#3b82f6', '#10b981', '#fbbf24', '#a855f7'];

    for (let i = 0; i < 90; i++) {
      particles.push({
        x: canvas.width / 2 + (Math.random() * 200 - 100),
        y: canvas.height / 2 - 100,
        vx: (Math.random() - 0.5) * 16,
        vy: (Math.random() - 0.8) * 16,
        color: colors[Math.floor(Math.random() * colors.length)],
        size: Math.random() * 8 + 4,
        rotation: Math.random() * 360,
        vr: (Math.random() - 0.5) * 12,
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
        p.vy += 0.35; // gravity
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
    <div className="relative min-h-[85vh] flex flex-col justify-between max-w-6xl mx-auto px-4 md:px-8 py-6 select-none">
      {/* Confetti Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 pointer-events-none z-50 w-full h-full"
      />

      {/* Top Header Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <button
          onClick={onBack}
          className="flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors px-3 py-1.5 rounded-lg hover:bg-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Exit Stage</span>
        </button>

        <div className="text-center order-first sm:order-none w-full sm:w-auto">
          <h2 className="text-sm font-bold text-white flex items-center justify-center gap-2">
            <span>{pack.name}</span>
            <span className="text-slate-500 text-xs">({packCount}x Pack)</span>
          </h2>
          <p className="text-[11px] text-slate-400">
            {stage === 'sealed'
              ? 'Tear the top foil strip to open'
              : stage === 'revealing'
              ? 'Click cards to flip and discover your pulls'
              : 'Rip complete: Keep cards in Vault or Sell for Coins'}
          </p>
        </div>

        {/* Right side controls: Reveal All + Quick Buy Drawer CTA */}
        <div className="flex items-center gap-2">
          {stage === 'revealing' && !allRevealed && (
            <button
              onClick={handleRevealAll}
              className="flex items-center gap-1.5 text-xs font-bold text-amber-300 hover:text-amber-200 bg-amber-500/10 border border-amber-500/30 px-3 py-1.5 rounded-lg hover:bg-amber-500/20 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Reveal All</span>
            </button>
          )}

          {stage === 'summary' && (
            <div className="text-xs text-amber-400 font-mono font-bold hidden md:block mr-1">
              +{totalUnsoldCoins.toLocaleString()} Coins Available
            </div>
          )}

          {/* Quick Buy Button and Coin Pill */}
          <div className="flex items-center gap-1.5 bg-slate-900/90 border border-slate-800 rounded-xl p-1 pl-2.5 shadow-inner">
            <div className="flex items-center gap-1 font-mono text-xs font-bold text-amber-400 pr-1">
              <Coins className="w-3.5 h-3.5 text-amber-400 fill-amber-400/20" />
              <span>{userCoins.toLocaleString()}</span>
            </div>
            <button
              onClick={() => onOpenCoinStore('slide-over')}
              className="flex items-center gap-1.5 text-xs font-extrabold bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 px-3 py-1.5 rounded-lg shadow-md hover:shadow-amber-500/20 active:scale-95 transition-all"
              title="Quick deposit coins via slide-over drawer"
            >
              <Sparkles className="w-3.5 h-3.5 fill-current" />
              <span>Quick Buy</span>
            </button>
          </div>
        </div>
      </div>

      {/* CENTER ARENA: Foil Pack or Ripped Cards */}
      <div className="my-auto py-8 flex flex-col items-center justify-center min-h-[460px]">
        {/* PHASE 1: Sealed Booster Pack with Simulated Physical Tearing Animation */}
        {(stage === 'sealed' || stage === 'tearing') && (
          <div className="flex flex-col items-center space-y-6">
            <div
              onClick={handleTearFoil}
              className={`relative cursor-pointer transition-transform duration-300 perspective-1500 ${
                stage === 'sealed' ? 'hover:scale-105 active:scale-95' : 'scale-100'
              }`}
            >
              {stage === 'sealed' ? (
                /* Static Pristine Sealed Pack with Interactive Tear Notch */
                <div className="relative w-64 md:w-72 h-96 rounded-2xl p-4 flex flex-col justify-between border-2 border-white/20 shadow-2xl overflow-hidden bg-slate-900 group">
                  {/* Pack Background Gradient */}
                  <div className={`absolute inset-0 bg-gradient-to-br ${pack.accentGradient} opacity-90`} />
                  <div className="absolute inset-0 foil-texture pointer-events-none z-10 opacity-70" />

                  {/* Top Foil Crimped Seal & Interactive Tear Strip */}
                  <div className="absolute top-0 inset-x-0 h-11 crimped-edge z-30 flex items-center justify-between px-3 border-b border-white/30">
                    {/* Left Tear Notch */}
                    <div className="flex items-center gap-1 bg-amber-400 text-slate-950 font-black text-[9px] tracking-wider uppercase px-2 py-0.5 rounded shadow-sm animate-pulse">
                      <span>✂ TEAR HERE</span>
                    </div>

                    <div className="text-[10px] font-mono text-white/80 font-bold tracking-widest hidden sm:block">
                      - - - - - - - - - -
                    </div>

                    <span className="text-white text-xs font-bold animate-bounce">➔</span>
                  </div>

                  {/* Pack Header */}
                  <div className="relative z-20 text-center pt-8">
                    {pack.maxPayoutUsd && (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 mb-2 rounded-full bg-amber-400 text-slate-950 font-black text-[10px] tracking-wider uppercase shadow-lg shadow-amber-500/30 animate-pulse">
                        <Sparkles className="w-3 h-3 fill-current" />
                        <span>PAYS OUT UP TO ${pack.maxPayoutUsd.toLocaleString()} USD</span>
                      </div>
                    )}
                    <div>
                      <span className="text-[11px] font-black uppercase tracking-widest text-white/90 drop-shadow">
                        POKÉMON TRADING CARD GAME
                      </span>
                      <h3 className="text-lg font-black text-amber-200 drop-shadow uppercase">
                        {pack.name}
                      </h3>
                    </div>
                  </div>

                  {/* Featured Pokemon Preview on Pack */}
                  <div className="relative z-20 mx-auto w-36 h-48 rounded-xl overflow-hidden border border-white/40 shadow-xl bg-black/40 group-hover:scale-102 transition-transform">
                    <img
                      src={pack.cardPool[0]?.images.small}
                      alt={pack.name}
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>

                  {/* Pack Bottom Seal */}
                  <div className="relative z-20 text-center pb-2">
                    <span className="text-xs font-black text-white tracking-widest drop-shadow">
                      {pack.cardCount * packCount} DIGITAL CARDS
                    </span>
                  </div>

                  {/* Bottom Crimped Edge */}
                  <div className="absolute bottom-0 inset-x-0 h-4 crimped-edge opacity-80 z-20" />
                </div>
              ) : (
                /* PHYSICAL PACK TEARING ANIMATION SEQUENCE */
                <div className="relative w-64 md:w-72 h-96 anim-pack-shake perspective-1500">
                  {/* Top Severed Foil Flap Peeling Up & Away */}
                  <div className="absolute top-0 inset-x-0 h-16 z-40 jagged-tear-top anim-tear-strip overflow-hidden rounded-t-2xl shadow-2xl border-t border-white/40">
                    <div className={`absolute inset-0 bg-gradient-to-br ${pack.accentGradient} opacity-95`} />
                    <div className="absolute top-0 inset-x-0 h-9 crimped-edge opacity-90" />
                    <div className="absolute inset-0 foil-texture pointer-events-none opacity-80" />
                    {/* Inner Silver Foil Glimpse on Peeling Back */}
                    <div className="absolute bottom-0 inset-x-0 h-4 silver-lining opacity-75" />
                  </div>

                  {/* Brilliant Flash of Light Across Tear Seam */}
                  <div className="absolute top-10 inset-x-0 h-3 z-50 anim-foil-flash bg-gradient-to-r from-transparent via-white to-transparent pointer-events-none shadow-[0_0_15px_rgba(255,255,255,1)]" />

                  {/* Cards Rising Out of the Ripped Pouch */}
                  <div className="absolute inset-x-4 top-8 h-80 z-20 anim-cards-emerge flex items-center justify-center">
                    <div className="relative w-44 h-64 rounded-xl shadow-2xl overflow-hidden border-2 border-amber-900/60 bg-slate-900">
                      <img
                        src={POKEMON_CARD_BACK}
                        alt="Emerging Cards"
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent flex items-end justify-center pb-3">
                        <span className="text-[11px] font-black text-amber-300 uppercase tracking-wider bg-black/80 px-2.5 py-0.5 rounded shadow">
                          Ripping Cards...
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Ripped Foil Pouch Body (Lower Half Peeling Open) */}
                  <div className="absolute inset-0 z-30 jagged-tear-body anim-tear-body overflow-hidden rounded-b-2xl border-b-2 border-white/20 shadow-2xl">
                    {/* Metallic Silver Foil Interior Pouch */}
                    <div className="absolute inset-0 silver-lining opacity-85" />

                    {/* Left Peeling Foil Flap */}
                    <div className="absolute inset-y-0 left-0 w-1/2 anim-foil-left origin-left">
                      <div className={`w-full h-full bg-gradient-to-br ${pack.accentGradient} opacity-90`} />
                      <div className="absolute inset-0 foil-texture opacity-70" />
                    </div>

                    {/* Right Peeling Foil Flap */}
                    <div className="absolute inset-y-0 right-0 w-1/2 anim-foil-right origin-right">
                      <div className={`w-full h-full bg-gradient-to-bl ${pack.accentGradient} opacity-90`} />
                      <div className="absolute inset-0 foil-texture opacity-70" />
                    </div>

                    {/* Bottom Crimped Seal */}
                    <div className="absolute bottom-0 inset-x-0 h-5 crimped-edge opacity-90 z-40" />
                  </div>
                </div>
              )}
            </div>

            {/* Instruction Callout */}
            {stage === 'sealed' ? (
              <button
                onClick={handleTearFoil}
                className="flex items-center gap-2 bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-black px-6 py-3 rounded-xl shadow-xl hover:from-amber-400 hover:to-amber-500 transition-all active:scale-95 text-sm cursor-pointer"
              >
                <Sparkles className="w-4 h-4 fill-current" />
                <span>TEAR PACK FOIL OPEN</span>
              </button>
            ) : (
              <div className="flex items-center gap-2 text-xs font-bold text-amber-300 bg-slate-900/80 px-4 py-2 rounded-xl border border-amber-500/30">
                <span className="animate-spin">⚡</span>
                <span>Ripping foil wrapper & drawing cards...</span>
              </div>
            )}
          </div>
        )}

        {/* PHASE 2 & 3: Revealed or Peeling Cards */}
        {(stage === 'revealing' || stage === 'summary') && (
          <div className="w-full space-y-6">
            {/* Interactive Cards Display Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4 md:gap-5 justify-center">
              {cards.map((item, idx) => {
                const isSecret =
                  item.card.rarity === 'Special Illustration Rare' ||
                  item.card.rarity === 'Hyper Rare / Gold' ||
                  item.card.rarity === 'Secret Rare';
                const isHolo = item.card.rarity === 'Rare Holo' || item.card.rarity === 'Illustration Rare';

                return (
                  <div
                    key={item.id}
                    className="flex flex-col items-center space-y-2 group"
                  >
                    {/* Card container with 3D Flip */}
                    <div
                      onClick={() => handleFlipCard(idx)}
                      className="relative w-36 sm:w-40 md:w-48 h-52 sm:h-56 md:h-64 cursor-pointer perspective-1000"
                    >
                      <div
                        className={`w-full h-full rounded-xl transition-all duration-500 preserve-3d shadow-xl relative ${
                          item.isFlipped ? 'rotate-y-180' : 'hover:-translate-y-2'
                        } ${item.isSold ? 'opacity-40 grayscale' : ''}`}
                      >
                        {/* FRONT FACE: Authentic Card Back (visible before flip) */}
                        <div className="absolute inset-0 w-full h-full rounded-xl overflow-hidden border-2 border-amber-900/60 backface-hidden bg-slate-900 shadow-lg">
                          <img
                            src={POKEMON_CARD_BACK}
                            alt="Card Back"
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          {/* Shimmer on hover */}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent flex items-end justify-center pb-3">
                            <span className="text-[11px] font-bold text-amber-300 bg-black/70 px-2 py-0.5 rounded backdrop-blur-sm">
                              Click to Flip
                            </span>
                          </div>
                        </div>

                        {/* BACK FACE: Real Pokémon Card Art (visible after flip) */}
                        <div className="absolute inset-0 w-full h-full rounded-xl overflow-hidden border-2 border-slate-700 backface-hidden rotate-y-180 bg-slate-900 shadow-2xl">
                          {/* Holographic Sheen Layer */}
                          {isSecret && (
                            <div className="absolute inset-0 secret-rare-gradient pointer-events-none z-20" />
                          )}
                          {isHolo && !isSecret && (
                            <div className="absolute inset-0 holo-gradient pointer-events-none z-20" />
                          )}

                          {/* Real Card Art */}
                          <img
                            src={item.card.images.large}
                            alt={item.card.name}
                            className="w-full h-full object-cover"
                            referrerPolicy="no-referrer"
                          />

                          {/* Sold Ribbon */}
                          {item.isSold && (
                            <div className="absolute inset-0 bg-slate-950/80 z-30 flex flex-col items-center justify-center p-2 text-center">
                              <CheckCircle className="w-6 h-6 text-emerald-400 mb-1" />
                              <span className="text-xs font-bold text-emerald-300">
                                Sold for +{item.card.coinSellValue.toLocaleString()} Coins
                              </span>
                            </div>
                          )}

                          {/* Rarity Flare Glow */}
                          {isSecret && (
                            <div className="absolute top-1 right-1 z-20">
                              <span className="text-[9px] font-black uppercase px-1.5 py-0.5 rounded bg-rose-600/90 text-white shadow">
                                Grail
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Card Information & Action (Visible when flipped) */}
                    {item.isFlipped && (
                      <div className="w-full text-center space-y-1 px-1">
                        <div className="flex items-center justify-center gap-1">
                          <span className="text-xs font-bold text-white truncate max-w-[130px]">
                            {item.card.name}
                          </span>
                        </div>

                        {/* Rarity & TCG Value */}
                        <div className="flex items-center justify-center gap-1.5 text-[10px] text-slate-400">
                          <span>{item.card.rarity.replace('Special Illustration Rare', 'SIR')}</span>
                          <span>·</span>
                          <span className="text-slate-400 font-mono text-[10px]">
                            Ref: ${item.card.tcgplayer?.marketPrice?.toFixed(2) || '1.00'}
                          </span>
                        </div>

                        {/* Instant Sell-Back / Inspect Controls */}
                        {!item.isSold ? (
                          <div className="flex items-center justify-center gap-1 pt-1">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSellSingleCard(idx);
                              }}
                              title="Recycle card for PokéCoins added directly to your balance to rip more packs"
                              className="text-[10px] font-bold bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded transition-colors"
                            >
                              Recycle +{item.card.coinSellValue} 🪙
                            </button>

                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onInspectCard(item.card);
                              }}
                              title="Inspect card in 3D"
                              className="p-1 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded transition-colors"
                            >
                              <Eye className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[10px] font-mono text-slate-500">
                            Recycled for Coins
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM ACTION BAR */}
      {(stage === 'revealing' || stage === 'summary') && (
        <div className="sticky bottom-0 bg-slate-950/95 border-t border-slate-800 p-4 rounded-xl backdrop-blur-md shadow-2xl flex flex-wrap items-center justify-between gap-4 mt-6">
          {/* Rip Statistics */}
          <div className="flex items-center gap-4 text-xs">
            <div>
              <span className="text-slate-400 block text-[10px]">Catalog Ref Price</span>
              <span className="font-mono text-slate-300 font-bold text-sm">
                ${totalMarketUsd.toFixed(2)} USD
              </span>
            </div>

            <div className="h-6 w-[1px] bg-slate-800" />

            <div>
              <span className="text-slate-400 block text-[10px]">Sellback to Balance (No Fiat)</span>
              <span className="font-mono text-amber-300 font-bold text-sm">
                +{totalUnsoldCoins.toLocaleString()} PokéCoins
              </span>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-2.5">
            {unsoldCards.length > 0 && (
              <button
                onClick={handleSellAllUnsold}
                title="Cards sell back for PokéCoins added to balance"
                className="flex items-center gap-1.5 text-xs font-bold bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 px-3.5 py-2.5 rounded-xl transition-all active:scale-95"
              >
                <Coins className="w-3.5 h-3.5 text-amber-400" />
                <span>Sell All for +{totalUnsoldCoins} Coins</span>
              </button>
            )}

            <button
              onClick={handleKeepAllUnsold}
              className="flex items-center gap-1.5 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white px-3.5 py-2.5 rounded-xl transition-colors"
            >
              <Layers className="w-3.5 h-3.5 text-slate-300" />
              <span>Send to Vault</span>
            </button>

            {userCoins < pack.costCoins * packCount ? (
              <button
                onClick={() => onOpenCoinStore('slide-over')}
                className="flex items-center gap-1.5 text-xs font-bold bg-gradient-to-r from-amber-500 via-emerald-500 to-amber-500 hover:from-amber-400 hover:to-emerald-400 text-slate-950 px-4 py-2.5 rounded-xl shadow-lg active:scale-95 transition-all animate-pulse"
              >
                <Coins className="w-3.5 h-3.5 fill-current" />
                <span>⚡ Quick Buy Coins ({userCoins.toLocaleString()} 🪙 left)</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => onOpenCoinStore('slide-over')}
                  className="flex items-center gap-1.5 text-xs font-bold text-amber-400 hover:text-amber-300 bg-amber-500/10 border border-amber-500/30 px-3 py-2.5 rounded-xl transition-all hover:bg-amber-500/20 active:scale-95"
                  title="Quick deposit coins without leaving pack rip"
                >
                  <Coins className="w-3.5 h-3.5" />
                  <span>+ Quick Buy</span>
                </button>
                <button
                  onClick={handleRipAgainClick}
                  className="flex items-center gap-1.5 text-xs font-bold bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 px-4 py-2.5 rounded-xl shadow-lg active:scale-95 transition-all"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Rip Again ({(pack.costCoins * packCount).toLocaleString()} 🪙)</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
