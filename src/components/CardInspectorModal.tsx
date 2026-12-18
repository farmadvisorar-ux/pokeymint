import React, { useState, useRef } from 'react';
import { PokemonCard } from '../types/pokemon';
import { POKEMON_CARD_BACK } from '../services/pokemonTcgApi';
import { X, Coins, ShieldCheck, Crown } from 'lucide-react';
import { sound } from '../utils/audio';
import { useLiveSolPrice, formatSolAmount } from '../hooks/useLiveSolPrice';
import { SolanaMark } from './Navbar';

interface CardInspectorModalProps {
  card: PokemonCard | null;
  onClose: () => void;
  onSellCard?: (card: PokemonCard) => void;
  canSell?: boolean;
}

export const CardInspectorModal: React.FC<CardInspectorModalProps> = ({
  card,
  onClose,
  onSellCard,
  canSell = false,
}) => {
  const { priceUsd: solPriceUsd } = useLiveSolPrice();
  const [rotateX, setRotateX] = useState<number>(0);
  const [rotateY, setRotateY] = useState<number>(0);
  const [glarePos, setGlarePos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const cardRef = useRef<HTMLDivElement | null>(null);

  if (!card) return null;

  const marketPrice = card.tcgplayer?.marketPrice || 1.0;
  const isMythic = marketPrice >= 1000;
  const isSecret =
    isMythic ||
    card.rarity === 'Special Illustration Rare' ||
    card.rarity === 'Hyper Rare / Gold' ||
    card.rarity === 'Secret Rare';
  const isHolo = card.rarity === 'Rare Holo' || card.rarity === 'Illustration Rare';

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    const rotX = ((y - centerY) / centerY) * -18;
    const rotY = ((x - centerX) / centerX) * 18;

    setRotateX(rotX);
    setRotateY(rotY);
    setGlarePos({
      x: (x / rect.width) * 100,
      y: (y / rect.height) * 100,
    });
  };

  const handleMouseLeave = () => {
    setRotateX(0);
    setRotateY(0);
    setGlarePos({ x: 50, y: 50 });
  };

  const handleSell = () => {
    if (onSellCard) {
      sound.playCoins();
      onSellCard(card);
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/88 backdrop-blur-xl animate-in fade-in duration-200"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full max-w-2xl obsidian-modal-shell animate-modal-spring rounded-3xl p-6 sm:p-7 overflow-hidden flex flex-col md:flex-row gap-6 items-center ${
          isMythic ? 'border-beam-gold' : 'border-beam-emerald'
        }`}
      >
        {/* Top Metallic Specular Accent */}
        <div
          className={`absolute top-0 inset-x-10 h-px pointer-events-none ${
            isMythic
              ? 'bg-gradient-to-r from-transparent via-amber-300/80 to-transparent'
              : 'bg-gradient-to-r from-transparent via-[#CCFF00]/60 to-transparent'
          }`}
        />

        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 transition-colors z-30 cursor-pointer"
          title="Close Inspector"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 3D Tilt Card Container */}
        <div className="perspective-1500 w-64 h-92 sm:w-72 sm:h-96 shrink-0 flex items-center justify-center relative">
          {/* Volumetric Glow Behind Card */}
          <div
            className="absolute w-64 h-64 rounded-full blur-3xl opacity-40 pointer-events-none"
            style={{
              background: isMythic
                ? 'radial-gradient(circle, rgba(250,204,21,0.75) 0%, transparent 72%)'
                : isSecret
                ? 'radial-gradient(circle, rgba(204,255,0,0.55) 0%, rgba(168,85,247,0.3) 50%, transparent 72%)'
                : 'radial-gradient(circle, rgba(56,189,248,0.45) 0%, transparent 72%)',
            }}
          />

          <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{
              transform: `perspective(1100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.03, 1.03, 1.03)`,
              transition: 'transform 0.1s ease-out',
            }}
            className={`relative z-10 w-full h-full rounded-2xl overflow-hidden border-2 shadow-2xl cursor-grab active:cursor-grabbing bg-[#05060A] ${
              isMythic
                ? 'border-amber-300/80 sir-grail-aura'
                : isSecret
                ? 'border-[#CCFF00]/70'
                : 'border-white/20'
            }`}
          >
            {/* High-Res Card Artwork */}
            <img
              src={card.images.large || card.images.small}
              alt={card.name}
              onError={(e) => {
                if (card.images.small && e.currentTarget.src !== card.images.small) {
                  e.currentTarget.src = card.images.small;
                } else {
                  e.currentTarget.src = POKEMON_CARD_BACK;
                }
              }}
              className="w-full h-full object-cover card-img-crisp"
              referrerPolicy="no-referrer"
            />

            {/* Dynamic Specular Glare Overlay */}
            <div
              style={{
                background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255, 255, 255, 0.48) 0%, rgba(255, 255, 255, 0) 65%)`,
              }}
              className="absolute inset-0 pointer-events-none mix-blend-overlay z-20"
            />

            {/* Holofoil Diffraction */}
            {isSecret && (
              <div className="absolute inset-0 secret-rare-gradient pointer-events-none z-10" />
            )}
            {isHolo && !isSecret && (
              <div className="absolute inset-0 holo-gradient pointer-events-none z-10" />
            )}
          </div>
        </div>

        {/* Card Details & Sell-Back Controls */}
        <div className="flex-1 space-y-4 w-full">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              {isMythic && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300 text-[10px] font-black uppercase">
                  <Crown className="w-3 h-3 fill-current" />
                  SOVEREIGN GRAIL
                </span>
              )}
              <span className="text-xs font-bold uppercase tracking-wider text-[#CCFF00]">
                {card.setName}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-xs font-mono text-slate-400">#{card.number}</span>
            </div>

            <h2 className="text-2xl font-black text-white font-display mt-1 leading-tight">
              {card.name}
            </h2>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-1.5">
              <span className="px-2 py-0.5 rounded-md bg-white/[0.05] border border-white/10 text-slate-200 font-semibold">
                {card.rarity}
              </span>
              {card.hp && <span className="font-bold text-rose-400">{card.hp} HP</span>}
              {card.artist && <span className="text-slate-400">Art: {card.artist}</span>}
            </div>
          </div>

          {/* Value Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 p-4 rounded-2xl bg-black/55 border border-white/10">
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Reference Market Value
              </span>
              <span className="text-lg font-mono font-black text-emerald-400 block mt-0.5">
                $
                {marketPrice.toLocaleString('en-US', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </span>
              <span className="text-[10px] font-mono text-[#14F195] flex items-center gap-1 mt-0.5">
                <SolanaMark className="w-2.5 h-2.5" />
                <span>≈ {formatSolAmount(marketPrice, solPriceUsd)} SOL</span>
              </span>
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Instant Coin Sell-Back
              </span>
              <div className="flex items-center gap-1.5 text-lg font-mono font-black text-[#CCFF00] mt-0.5">
                <Coins className="w-4 h-4 fill-current shrink-0" />
                <span>{card.coinSellValue.toLocaleString()}</span>
              </div>
              <span className="text-[10px] font-mono text-slate-500 block mt-0.5">
                100% PokéCoins Credit
              </span>
            </div>
          </div>

          {/* Digital Collectible Notice */}
          <div className="flex items-center gap-2 p-3 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-[#14F195] shrink-0" />
            <span>
              100% digital vault collectible · Recycle anytime for PokéCoins to rip more packs (no
              physical shipping or fiat cashouts).
            </span>
          </div>

          {/* Action CTAs */}
          <div className="space-y-2 pt-1">
            {canSell && onSellCard && (
              <button
                onClick={handleSell}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-black text-xs uppercase tracking-wider lastpack-btn-lime shadow-lg shadow-[#CCFF00]/20 transition-transform active:scale-95 cursor-pointer"
              >
                <Coins className="w-4 h-4" />
                <span>Sell for +{card.coinSellValue.toLocaleString()} PokéCoins</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-xl font-bold text-xs uppercase tracking-wider bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-200 transition-colors cursor-pointer"
            >
              Close Inspector
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
