import React from 'react';
import {
  Coins,
  Volume2,
  VolumeX,
  ShieldCheck,
  Layers,
  Trophy,
  LogIn,
  Package,
  ArrowRight,
  Mail,
  TrendingUp,
  TrendingDown,
  Crown,
} from 'lucide-react';
import { sound } from '../utils/audio';
import { UserProfile } from '../types/pokemon';
import { useLiveSolPrice } from '../hooks/useLiveSolPrice';

// External trading links for POKEY Coin
export const JUPITER_BUY_URL = 'https://jup.ag/tokens/6Co6T9nJYGkd3jc43MdAobqYptCHRw7mZ3qms9qUjupx';
export const MOONSHOOT_BUY_URL = 'https://moonshot.com/3SmrpzaFWZPVAz26HTyxUnLcTEkY48hTkkrsgZvTmoon?ref=NIHKdt&via=share';

// Official Solana Logo Mark SVG
export const SolanaMark: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 397.7 311.7" className={className} fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="solGradNav" x1="360.88" y1="351.46" x2="141.21" y2="-69.29" gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#00FFA3" />
        <stop offset="1" stopColor="#DC1FFF" />
      </linearGradient>
    </defs>
    <path
      d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1l62.7-62.7z"
      fill="url(#solGradNav)"
    />
    <path
      d="M64.6 3.8C67.1 1.4 70.4 0 73.8 0h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1L64.6 3.8z"
      fill="url(#solGradNav)"
    />
    <path
      d="M333.1 120.1c-2.4-2.4-5.7-3.8-9.2-3.8H6.5c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1l-62.7-62.7z"
      fill="url(#solGradNav)"
    />
  </svg>
);

interface NavbarProps {
  currentTab: 'packs' | 'leaderboard' | 'vault' | 'explorer' | 'odds' | 'admin';
  setCurrentTab: (tab: 'packs' | 'leaderboard' | 'vault' | 'explorer' | 'odds' | 'admin') => void;
  coins: number;
  tcgFunds: number;
  onOpenCoinStore: () => void;
  vaultCount: number;
  isMuted: boolean;
  onToggleMute: () => void;
  currentUser: UserProfile | null;
  onOpenAuth?: () => void;
  onClaimFreePack?: () => void;
  onOpenSupport?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentTab,
  setCurrentTab,
  coins,
  onOpenCoinStore,
  vaultCount,
  isMuted,
  onToggleMute,
  currentUser,
  onOpenAuth,
  onClaimFreePack,
  onOpenSupport,
}) => {
  const { priceUsd: solPriceUsd, direction: solDirection, isLoading: solLoading } = useLiveSolPrice();

  return (
    <>
      {/* TOP ANNOUNCEMENT & LIVE SOL TICKER BAR (ALWAYS VISIBLE) */}
      <div className="bg-gradient-to-r from-[#04060C] via-[#0B1526] to-[#04060C] border-b border-white/10 px-3 sm:px-6 py-2 relative overflow-hidden z-50">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#CCFF00]/12 via-[#14F195]/8 to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-4 relative">
          {/* Left: Always-Visible Live SOL/USD Ticker Pill */}
          <button
            type="button"
            onClick={() => {
              sound.playCardFlip();
              onOpenCoinStore();
            }}
            title="Live Solana (SOL/USD) spot price — Click to deposit SOL"
            className="flex items-center gap-2 px-2.5 sm:px-3 py-1 rounded-full bg-[#090D16]/95 border border-[#14F195]/40 hover:border-[#14F195] shadow-[0_0_18px_rgba(20,241,149,0.18)] transition-all shrink-0 cursor-pointer group"
          >
            <span className="flex h-2 w-2 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#14F195] opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#14F195]" />
            </span>
            <SolanaMark className="w-3.5 h-3.5 shrink-0" />
            <span className="text-[10px] font-black uppercase tracking-wider text-slate-300 hidden xs:inline">
              SOL
            </span>
            <span className="font-mono text-xs font-black text-[#14F195] tabular-nums tracking-tight">
              ${solPriceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            {solDirection === 'up' && <TrendingUp className="w-3 h-3 text-emerald-400" />}
            {solDirection === 'down' && <TrendingDown className="w-3 h-3 text-rose-400" />}
            {solLoading && (
              <span className="text-[9px] font-mono text-slate-500 hidden sm:inline">LIVE</span>
            )}
          </button>

          {/* Center: Home of the $750,000 Pack + Jupiter Listing */}
          <div className="flex-1 hidden md:flex items-center justify-center gap-3 text-xs font-bold tracking-wide text-white text-center">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-500/15 text-amber-300 border border-amber-400/40 shadow-[0_0_12px_rgba(245,158,11,0.2)]">
              <Crown className="w-3 h-3 text-amber-300 fill-amber-300" />
              HOME OF THE $750,000 PACK
            </span>
            <span className="text-slate-600">•</span>
            <span className="font-extrabold uppercase text-slate-100 flex items-center gap-1.5">
              <span className="text-[#CCFF00] font-black drop-shadow-[0_0_10px_rgba(204,255,0,0.5)]">
                POKEY Coin
              </span>
              <span className="text-slate-300">live on</span>
              <span className="text-cyan-300 font-black tracking-wider bg-cyan-950/90 border border-cyan-500/50 px-2 py-0.5 rounded-md">
                Jupiter
              </span>
            </span>
          </div>

          {/* Right: Buy on Jupiter CTA */}
          <a
            href={JUPITER_BUY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="lastpack-btn-lime px-3 sm:px-4 py-1 text-[10px] sm:text-[11px] font-black uppercase rounded-lg flex items-center gap-1.5 shadow-md shadow-[#CCFF00]/20 shrink-0 active:scale-95 cursor-pointer hover:scale-105 transition-transform"
          >
            <span>BUY POKEY</span>
            <ArrowRight className="w-3 h-3" />
          </a>
        </div>
      </div>

      {/* MAIN STICKY GLASS NAVBAR */}
      <header className="sticky top-0 z-40 bg-[#05060B]/88 backdrop-blur-xl border-b border-white/[0.08] px-3 sm:px-6 lg:px-8 py-3 shadow-[0_10px_40px_rgba(0,0,0,0.6)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 lg:gap-4">
          {/* Zone 1: Brand & Core Nav */}
          <div className="flex items-center gap-3 lg:gap-4 shrink-0">
            <div
              onClick={() => setCurrentTab('packs')}
              className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 group select-none"
            >
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#161926] to-[#0A0C12] border border-white/15 flex items-center justify-center p-1 group-hover:border-[#CCFF00] group-hover:shadow-[0_0_20px_rgba(204,255,0,0.3)] transition-all">
                <svg viewBox="0 0 40 40" className="w-5 h-5" fill="none">
                  <path
                    d="M20 2L35.5885 11V29L20 38L4.41154 29V11L20 2Z"
                    stroke="#CCFF00"
                    strokeWidth="4"
                    strokeLinejoin="round"
                  />
                  <circle cx="20" cy="20" r="5" fill="#CCFF00" />
                </svg>
              </div>
              <div className="flex flex-col">
                <span className="text-xl font-black tracking-tight text-white uppercase font-display leading-none">
                  Poké<span className="text-[#CCFF00]">Mint</span>
                </span>
                <span className="text-[9px] font-mono font-bold uppercase tracking-[0.2em] text-amber-300/90 leading-tight mt-0.5">
                  $750K VAULT
                </span>
              </div>
            </div>

            <div className="hidden md:block h-6 w-px bg-white/10" />

            {/* Nav Tabs */}
            <nav className="hidden md:flex items-center gap-1 text-xs font-black uppercase tracking-wider">
              <button
                onClick={() => {
                  setCurrentTab('packs');
                  sound.playCardFlip();
                }}
                className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-2 rounded-xl transition-all cursor-pointer ${
                  currentTab === 'packs'
                    ? 'bg-white/[0.08] text-[#CCFF00] shadow-inner border border-white/15'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Layers className="w-4 h-4 text-[#CCFF00]" />
                <span>Packs</span>
              </button>

              <button
                onClick={() => {
                  setCurrentTab('vault');
                  sound.playCardFlip();
                }}
                className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-2 rounded-xl transition-all cursor-pointer ${
                  currentTab === 'vault'
                    ? 'bg-white/[0.08] text-[#CCFF00] shadow-inner border border-white/15'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Package className="w-4 h-4 text-purple-400" />
                <span>Vault</span>
                {vaultCount > 0 && (
                  <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-[#CCFF00] text-black font-extrabold font-mono">
                    {vaultCount}
                  </span>
                )}
              </button>

              <button
                onClick={() => {
                  setCurrentTab('leaderboard');
                  sound.playCardFlip();
                }}
                className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-2 rounded-xl transition-all cursor-pointer ${
                  currentTab === 'leaderboard'
                    ? 'bg-white/[0.08] text-[#CCFF00] shadow-inner border border-white/15'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Trophy className="w-4 h-4 text-amber-400" />
                <span>Leaderboard</span>
              </button>

              <button
                onClick={() => {
                  setCurrentTab('odds');
                  sound.playCardFlip();
                }}
                className={`flex items-center gap-1.5 px-2.5 lg:px-3 py-2 rounded-xl transition-all cursor-pointer ${
                  currentTab === 'odds'
                    ? 'bg-white/[0.08] text-[#CCFF00] shadow-inner border border-white/15'
                    : 'text-slate-400 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-[#14F195]" />
                <span>Fair Odds</span>
              </button>

              <button
                onClick={() => {
                  if (onOpenSupport) onOpenSupport();
                  sound.playCardFlip();
                }}
                className="flex items-center gap-1.5 px-2.5 py-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/[0.04] transition-all cursor-pointer"
                title="Support (support@pokeymint.com)"
              >
                <Mail className="w-4 h-4 text-[#CCFF00]" />
                <span className="hidden 2xl:inline">Support</span>
              </button>
            </nav>
          </div>

          {/* Zone 2: Live SOL Rate + Free Pack + Wallet Actions */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Compact Sticky SOL Price Pill inside main header too (visible even after scrolling past announcement bar!) */}
            <button
              type="button"
              onClick={() => {
                sound.playCardFlip();
                onOpenCoinStore();
              }}
              className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-[#0D121D] border border-[#14F195]/30 hover:border-[#14F195] transition-all cursor-pointer shadow-inner"
              title="Live Solana (SOL) Price — Click to Deposit SOL"
            >
              <SolanaMark className="w-3.5 h-3.5" />
              <span className="font-mono text-xs font-black text-[#14F195] tabular-nums">
                ${solPriceUsd.toFixed(2)}
              </span>
            </button>

            {/* Free Pack Eligibility Pill */}
            <div
              onClick={() => {
                if (!currentUser) {
                  if (onOpenAuth) onOpenAuth();
                } else if (!currentUser.hasClaimedFreePack) {
                  if (onClaimFreePack) onClaimFreePack();
                } else {
                  sound.playCardFlip();
                }
              }}
              className={`hidden 2xl:flex items-center gap-2 border px-3 py-1.5 rounded-xl transition-all group ${
                currentUser?.hasClaimedFreePack
                  ? 'bg-[#10121B] border-white/10 opacity-55 cursor-default'
                  : 'bg-gradient-to-r from-purple-950/90 via-indigo-950/80 to-purple-950/90 border-purple-500/40 hover:border-[#CCFF00]/60 cursor-pointer shadow-lg'
              }`}
            >
              <div className="flex flex-col text-left">
                <span className="text-[10px] font-black uppercase text-amber-300 tracking-wider leading-tight">
                  FREE PACK
                </span>
                <span className="text-[9px] font-bold text-white/90 flex items-center gap-1 leading-tight">
                  <span>
                    {currentUser?.hasClaimedFreePack
                      ? 'CLAIMED ✓'
                      : !currentUser
                      ? 'ON SIGNUP'
                      : 'READY'}
                  </span>
                  {!currentUser?.hasClaimedFreePack && (
                    <ArrowRight className="w-2.5 h-2.5 text-[#CCFF00]" />
                  )}
                </span>
              </div>
              <img
                src="/packs/pack-free-starter.jpg"
                alt="Free Pack"
                className={`w-6 h-8 object-contain studio-render-blend rounded drop-shadow transition-transform ${
                  currentUser?.hasClaimedFreePack ? 'grayscale opacity-50' : 'group-hover:scale-110'
                }`}
              />
            </div>

            {/* Audio Toggle */}
            <button
              onClick={() => {
                onToggleMute();
                if (isMuted) sound.playCardFlip();
              }}
              title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
              className="p-2 text-slate-400 hover:text-white hover:bg-white/[0.06] border border-transparent hover:border-white/10 rounded-xl transition-colors hidden sm:block cursor-pointer"
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-slate-500" />
              ) : (
                <Volume2 className="w-4 h-4 text-[#CCFF00]" />
              )}
            </button>

            {/* Wallet & Balance */}
            {currentUser ? (
              <>
                <div className="flex items-center bg-[#0C0E16] border border-white/15 rounded-xl p-1 pl-2.5 shadow-inner">
                  <div className="flex items-center gap-1.5 mr-2">
                    <Coins className="w-3.5 h-3.5 text-[#CCFF00] shrink-0" />
                    <span className="font-mono text-xs md:text-sm font-extrabold text-white tabular-nums">
                      {coins.toLocaleString()}
                    </span>
                  </div>

                  <button
                    onClick={onOpenCoinStore}
                    className="bg-gradient-to-r from-[#14F195] to-[#CCFF00] hover:brightness-110 text-black text-[11px] font-black uppercase px-3 py-1.5 rounded-lg active:scale-95 shadow-md flex items-center gap-1 cursor-pointer transition-all"
                  >
                    <span>+ SOL</span>
                  </button>
                </div>

                <button
                  onClick={onOpenAuth}
                  title={`Trainer: ${currentUser.username} (${currentUser.id})`}
                  className="flex items-center gap-2 bg-[#12141D] hover:bg-[#1A1D2B] border border-white/15 px-2.5 py-1.5 rounded-xl transition-all cursor-pointer"
                >
                  <div className="w-6 h-6 rounded-md bg-gradient-to-br from-[#CCFF00] to-[#14F195] text-black font-black text-[11px] flex items-center justify-center">
                    {currentUser.username.substring(0, 1).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline text-xs font-bold text-white max-w-[80px] truncate">
                    {currentUser.username}
                  </span>
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={onOpenAuth}
                  className="flex items-center gap-1.5 bg-white/[0.05] hover:bg-white/[0.1] border border-white/15 px-3.5 py-2 rounded-xl text-xs font-bold text-white uppercase tracking-wider transition-all cursor-pointer"
                >
                  <LogIn className="w-3.5 h-3.5 text-slate-300" />
                  <span>Log In</span>
                </button>

                <button
                  onClick={onOpenAuth}
                  className="lastpack-btn-lime px-4 sm:px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider shadow-lg shadow-[#CCFF00]/25 active:scale-95 cursor-pointer"
                >
                  Join Now
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Navigation Tabs + Sticky SOL Price */}
        <div className="flex md:hidden items-center justify-around mt-2.5 pt-2 border-t border-white/10 text-xs font-bold uppercase">
          <button
            onClick={() => setCurrentTab('packs')}
            className={`flex items-center gap-1 py-1 px-2.5 rounded-lg ${
              currentTab === 'packs' ? 'text-[#CCFF00] bg-white/[0.08]' : 'text-slate-400'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Packs</span>
          </button>

          <button
            onClick={() => setCurrentTab('vault')}
            className={`flex items-center gap-1 py-1 px-2.5 rounded-lg ${
              currentTab === 'vault' ? 'text-[#CCFF00] bg-white/[0.08]' : 'text-slate-400'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Vault ({vaultCount})</span>
          </button>

          <button
            onClick={() => setCurrentTab('leaderboard')}
            className={`flex items-center gap-1 py-1 px-2.5 rounded-lg ${
              currentTab === 'leaderboard' ? 'text-[#CCFF00] bg-white/[0.08]' : 'text-slate-400'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Ranks</span>
          </button>

          <button
            onClick={() => setCurrentTab('odds')}
            className={`flex items-center gap-1 py-1 px-2.5 rounded-lg ${
              currentTab === 'odds' ? 'text-[#CCFF00] bg-white/[0.08]' : 'text-slate-400'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Odds</span>
          </button>
        </div>
      </header>
    </>
  );
};
