import React from 'react';
import { X, ShieldCheck, PieChart, Coins, Scale, Sparkles, Award } from 'lucide-react';
import { UserWallet } from '../types/pokemon';

interface EconomicsOddsModalProps {
  isOpen: boolean;
  onClose: () => void;
  wallet: UserWallet;
}

export const EconomicsOddsModal: React.FC<EconomicsOddsModalProps> = ({
  isOpen,
  onClose,
  wallet,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/88 backdrop-blur-xl"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl obsidian-modal-shell rounded-3xl p-6 overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300">
              <Scale className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white uppercase tracking-tight font-display">
                PokéMint Drop Odds &amp; Vault Mechanics
              </h2>
              <span className="text-xs text-slate-400">
                Pack tier probabilities, digital collectibles &amp; instant PokéCoin sell-back
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto py-5 space-y-6 text-xs text-slate-300">
          {/* Key Metric Highlights */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
              <span className="text-[11px] text-slate-500 block">Instant Coin Buyback</span>
              <span className="text-2xl font-black font-mono text-emerald-400">100%</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Direct to your wallet anytime
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
              <span className="text-[11px] text-slate-500 block">Physical Inventory Held</span>
              <span className="text-2xl font-black font-mono text-amber-400">0 Cards</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                100% digital API drops
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-950/80 border border-slate-800">
              <span className="text-[11px] text-slate-500 block">Physical Cards Mailed</span>
              <span className="text-2xl font-black font-mono text-indigo-400">0.0%</span>
              <span className="text-[10px] text-slate-400 block mt-0.5">
                Zero shipping or fulfillment
              </span>
            </div>
          </div>

          {/* Section: What Selling Cards Actually Does */}
          <div className="space-y-2 p-4 rounded-xl bg-gradient-to-r from-amber-500/10 via-slate-950 to-amber-500/5 border border-amber-500/30">
            <div className="flex items-center gap-2 font-bold text-sm text-amber-300">
              <Coins className="w-4 h-4 text-amber-400" />
              <span>What Selling Cards Actually Does: Instant Coin Recycling</span>
            </div>
            <p className="leading-relaxed text-slate-300 text-[11px]">
              When you sell cards from your digital vault, you receive <strong className="text-[#CCFF00]">PokéCoins</strong> directly into your virtual account balance so you can unlock and rip more booster packs. <strong className="text-white">There are zero cash withdrawals, no fiat redemptions, and no physical mail-outs.</strong> Verified Solana (SOL) deposits purchase virtual PokéCoins for entertainment play, and selling back cards recycles them into PokéCoins for further rips.
            </p>
          </div>

          {/* Drop Rates Table */}
          <div className="space-y-2">
            <div className="flex items-center justify-between font-bold text-sm text-white px-1">
              <span className="flex items-center gap-1.5">
                <PieChart className="w-4 h-4 text-emerald-400" />
                Dynamic Multi-Tier Odds &amp; The $750,000 Sovereign Vault Pack
              </span>
              <span className="text-[11px] text-amber-400 font-mono font-bold">Packs $15 to $750,000 · Payouts to $5.275M</span>
            </div>

            <div className="border border-slate-800 rounded-xl overflow-hidden bg-slate-950/70">
              <table className="w-full text-left font-mono text-xs">
                <thead className="bg-slate-900/90 text-slate-400 text-[11px] border-b border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Pull Category</th>
                    <th className="py-2.5 px-3">Drop Probability</th>
                    <th className="py-2.5 px-3">Market Ref Cap</th>
                    <th className="py-2.5 px-3">Typical Coin Buyback</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-slate-300">
                  <tr>
                    <td className="py-2.5 px-3 font-sans font-medium text-slate-300">
                      Standard Bulk (Common / Basic)
                    </td>
                    <td className="py-2.5 px-3 text-white font-bold">~68.0%</td>
                    <td className="py-2.5 px-3 text-slate-400">$0.10 - $35.00</td>
                    <td className="py-2.5 px-3 text-amber-400">100 - 35,000 Coins</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-sans font-medium text-sky-300">
                      Exciting Holo / Double Rare (ex / Foil)
                    </td>
                    <td className="py-2.5 px-3 text-white font-bold">~22.0% (1 in ~4.5 rips)</td>
                    <td className="py-2.5 px-3 text-slate-300">$2.50 - $140.00</td>
                    <td className="py-2.5 px-3 text-amber-400">1,200 - 140,000 Coins</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-sans font-medium text-indigo-300">
                      Ultra Rare / Full Art (ex / V / Gold Star)
                    </td>
                    <td className="py-2.5 px-3 text-white font-bold">~7.0% (1 in ~14 rips)</td>
                    <td className="py-2.5 px-3 text-indigo-300">$10.00 - $850.00</td>
                    <td className="py-2.5 px-3 text-amber-400">8,000 - 850,000 Coins</td>
                  </tr>
                  <tr>
                    <td className="py-2.5 px-3 font-sans font-medium text-purple-300">
                      Secret Rare / High-Roller Grails
                    </td>
                    <td className="py-2.5 px-3 text-white font-bold">~2.7% (1 in ~37 rips)</td>
                    <td className="py-2.5 px-3 text-purple-300">$40.00 - $3,500.00</td>
                    <td className="py-2.5 px-3 text-amber-400">35,000 - 3,500,000 Coins</td>
                  </tr>
                  <tr className="bg-amber-950/30">
                    <td className="py-2.5 px-3 font-sans font-bold text-amber-300 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      <span>$750,000 Sovereign Vault Grails (PSA 10 Pikachu Illustrator)</span>
                    </td>
                    <td className="py-2.5 px-3 text-amber-300 font-bold">Up to 98% Sovereign</td>
                    <td className="py-2.5 px-3 text-amber-300 font-bold">Peak $5,275,000.00</td>
                    <td className="py-2.5 px-3 text-amber-300 font-bold">Up to 5.275B Coins</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-[10px] text-slate-500 italic px-1">
              * Home of the $750,000 Pack! Packs span $15.00 to $750,000.00. Minimum verified SOL deposit: $25.00 (25,000 PokéCoins). Peak Sovereign Vault reference grail: $5,275,000.00.
            </p>
          </div>

          {/* Digital Entertainment Architecture & TCG Funds */}
          <div className="space-y-2 p-4 rounded-xl bg-black/50 border border-white/10">
            <div className="flex items-center gap-2 font-bold text-sm text-[#14F195]">
              <ShieldCheck className="w-4 h-4" />
              <span>Digital Entertainment Architecture &amp; TCG Funds</span>
            </div>
            <ul className="space-y-1.5 list-disc list-inside text-slate-400 text-[11px] leading-relaxed">
              <li>
                <strong>TCG Funds Leaderboard:</strong> All pulled digital cards carry reference TCG market valuations up to $5,275,000.00 that rank your vault on the Global Trainer Leaderboard.
              </li>
              <li>
                <strong>Convert TCG Funds:</strong> You can recycle eligible virtual TCG portfolio funds directly into PokéCoins (at 1,000 PokéCoins / $1.00 reference value) to keep ripping packs.
              </li>
              <li>
                <strong>Virtual Entertainment Credits:</strong> From $15 classics to the flagship $750,000 Sovereign Vault Pack, PokéCoins and pulled cards are digital entertainment collectibles strictly for in-platform gameplay and leaderboard progression.
              </li>
              <li>
                <strong>100% Digital Vault (Zero Physical Shipping):</strong> Zero physical inventory is held and no physical cards are ever mailed, eliminating shipping delays and fulfillment friction.
              </li>
            </ul>
          </div>

          {/* User Session Statistics */}
          <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-white">
              <span>Your Session Statistics</span>
              <span className="text-amber-400 font-mono">
                {wallet.packsOpened} Packs Ripped
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1 font-mono text-[11px]">
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">Coins Spent</span>
                <span className="text-white font-bold">{wallet.totalCoinsSpent.toLocaleString()}</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">Coins Reclaimed</span>
                <span className="text-amber-400 font-bold">{wallet.totalCoinsReclaimed.toLocaleString()}</span>
              </div>
              <div className="p-2 rounded-lg bg-slate-900 border border-slate-800">
                <span className="text-slate-500 block text-[10px]">Packs Ripped</span>
                <span className="text-emerald-400 font-bold">{wallet.packsOpened.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-800 pt-4 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs transition-colors"
          >
            Close Overview
          </button>
        </div>
      </div>
    </div>
  );
};
