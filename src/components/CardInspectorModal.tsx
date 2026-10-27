import React, { useState, useRef } from 'react';
import { PokemonCard } from '../types/pokemon';
import { X, Coins, Sparkles, ExternalLink, ShieldCheck } from 'lucide-react';
import { sound } from '../utils/audio';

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
  const [rotateX, setRotateX] = useState<number>(0);
  const [rotateY, setRotateY] = useState<number>(0);
  const [glarePos, setGlarePos] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const cardRef = useRef<HTMLDivElement | null>(null);

  if (!card) return null;

  const isSecret =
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

    const rotX = ((y - centerY) / centerY) * -16;
    const rotY = ((x - centerX) / centerX) * 16;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl overflow-hidden flex flex-col md:flex-row gap-6 items-center">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors z-30"
        >
          <X className="w-5 h-5" />
        </button>

        {/* 3D Tilt Card Container */}
        <div className="perspective-1000 w-64 h-92 sm:w-72 sm:h-96 shrink-0 flex items-center justify-center">
          <div
            ref={cardRef}
            onMouseMove={handleMouseMove}
            onMouseLeave={handleMouseLeave}
            style={{
              transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`,
              transition: 'transform 0.1s ease-out',
            }}
            className="relative w-full h-full rounded-2xl overflow-hidden border-2 border-slate-700 shadow-2xl cursor-grab active:cursor-grabbing bg-slate-950"
          >
            {/* Real Card High-Res Image */}
            <img
              src={card.images.large}
              alt={card.name}
              className="w-full h-full object-cover"
              referrerPolicy="no-referrer"
            />

            {/* Dynamic Glare Overlay */}
            <div
              style={{
                background: `radial-gradient(circle at ${glarePos.x}% ${glarePos.y}%, rgba(255, 255, 255, 0.4) 0%, rgba(255, 255, 255, 0) 65%)`,
              }}
              className="absolute inset-0 pointer-events-none mix-blend-overlay z-20"
            />

            {/* Holofoil Glint */}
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
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-amber-400">
                {card.setName}
              </span>
              <span className="text-slate-600">·</span>
              <span className="text-xs font-mono text-slate-400">#{card.number}</span>
            </div>

            <h2 className="text-2xl font-black text-white font-display mt-0.5">
              {card.name}
            </h2>

            <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
              <span>{card.rarity}</span>
              {card.hp && (
                <>
                  <span>·</span>
                  <span className="font-bold text-red-400">{card.hp} HP</span>
                </>
              )}
              {card.artist && (
                <>
                  <span>·</span>
                  <span className="text-slate-400">Art: {card.artist}</span>
                </>
              )}
            </div>
          </div>

          {/* Value Metrics Grid */}
          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
            <div>
              <span className="text-[11px] text-slate-400 block">TCGPlayer Market Price</span>
              <span className="text-lg font-mono font-bold text-emerald-400">
                ${card.tcgplayer?.marketPrice ? card.tcgplayer.marketPrice.toFixed(2) : '1.00'} USD
              </span>
            </div>

            <div>
              <span className="text-[11px] text-slate-400 block">PokéMint Buyback Value</span>
              <div className="flex items-center gap-1.5 text-lg font-mono font-bold text-amber-400">
                <Coins className="w-4 h-4 fill-current" />
                <span>{card.coinSellValue.toLocaleString()} Coins</span>
              </div>
            </div>
          </div>

          {/* Legal Zero-Mailing Disclaimer */}
          <div className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400">
            <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              100% Digital Asset · Sells for PokéCoins to rip more packs (No fiat cashouts or mail-outs)
            </span>
          </div>

          {/* Action CTAs */}
          <div className="space-y-2 pt-2">
            {canSell && onSellCard && (
              <button
                onClick={handleSell}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 shadow-lg transition-transform active:scale-95"
              >
                <Coins className="w-4 h-4" />
                <span>Sell for +{card.coinSellValue.toLocaleString()} Coins (Added to Balance)</span>
              </button>
            )}

            <button
              onClick={onClose}
              className="w-full py-2.5 px-4 rounded-xl font-semibold text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors"
            >
              Keep in Vault
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
