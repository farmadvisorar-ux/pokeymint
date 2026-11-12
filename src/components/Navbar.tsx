import React, { useState } from 'react';
import {
  Sparkles,
  Coins,
  Volume2,
  VolumeX,
  ShieldCheck,
  Layers,
  Trophy,
  TrendingUp,
  LogIn,
  Package,
  Gift,
  ArrowRight,
  ShieldAlert,
  Mail,
  X,
} from 'lucide-react';
import { sound } from '../utils/audio';
import { UserProfile } from '../types/pokemon';

// External trading links for POKEY Coin
export const JUPITER_BUY_URL = 'https://jup.ag/tokens/6Co6T9nJYGkd3jc43MdAobqYptCHRw7mZ3qms9qUjupx';
export const MOONSHOOT_BUY_URL = 'https://moonshot.com/3SmrpzaFWZPVAz26HTyxUnLcTEkY48hTkkrsgZvTmoon?ref=NIHKdt&via=share';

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
  tcgFunds,
  onOpenCoinStore,
  vaultCount,
  isMuted,
  onToggleMute,
  currentUser,
  onOpenAuth,
  onClaimFreePack,
  onOpenSupport,
}) => {
  return (
    <>
      {/* TOP ANNOUNCEMENT BANNER: POKEY Coin now for sale on Jupiter */}
      <div className="bg-gradient-to-r from-[#06080F] via-[#0D1C2E] to-[#06080F] border-b border-[#CCFF00]/30 px-3 sm:px-6 py-2 relative overflow-hidden z-50">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-[#CCFF00]/15 via-cyan-500/10 to-transparent pointer-events-none" />
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 relative">
          <div className="flex-1 flex items-center justify-center gap-2 sm:gap-3 text-xs font-bold tracking-wide text-white flex-wrap text-center">
            <span className="flex h-2 w-2 relative shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#CCFF00] opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-[#CCFF00]"></span>
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-cyan-950/80 text-cyan-300 border border-cyan-500/40 shrink-0">
              🪐 JUPITER DEX
            </span>
            <span className="font-extrabold uppercase text-slate-100 flex items-center gap-1.5 flex-wrap justify-center">
              <span className="text-[#CCFF00] font-black drop-shadow-[0_0_10px_rgba(204,255,0,0.5)]">POKEY Coin</span>
              <span className="text-white">now for sale on</span>
              <span className="text-cyan-300 font-black tracking-wider bg-cyan-950/90 border border-cyan-500/50 px-2 py-0.5 rounded-md shadow-sm">
                Jupiter
              </span>
            </span>
          </div>

          <a
            href={JUPITER_BUY_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="lastpack-btn-lime px-3 sm:px-4 py-1 text-[11px] font-black uppercase rounded-lg flex items-center gap-1.5 shadow-md shadow-[#CCFF00]/20 shrink-0 active:scale-95 cursor-pointer hover:scale-105 transition-transform"
          >
            <span>BUY ON JUPITER</span>
            <ArrowRight className="w-3 h-3" />
          </a>
        </div>
      </div>

      <header className="sticky top-0 z-40 bg-[#0B0C10]/95 backdrop-blur-md border-b border-[#1A1C24] px-4 md:px-8 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 md:gap-6">
          {/* Zone 1: Lastpack-Style Brand & Core Nav */}
          <div className="flex items-center gap-4 lg:gap-6 shrink-0">
            {/* Brand Logo with Neon Lime Accent */}
            <div
              onClick={() => setCurrentTab('packs')}
              className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 group select-none"
            >
              <div className="w-8 h-8 rounded-lg bg-[#141620] border border-[#232738] flex items-center justify-center p-1 group-hover:border-[#CCFF00] transition-colors">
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
              <span className="text-xl font-black tracking-tight text-white uppercase font-display">
                Poké<span className="text-[#CCFF00]">Mint</span>
              </span>
            </div>

            {/* Subtle Divider */}
            <div className="hidden md:block h-6 w-px bg-[#1F2230]" />

            {/* Nav Tabs */}
            <nav className="hidden md:flex items-center gap-1.5 text-xs font-black uppercase tracking-wider">
              <button
                onClick={() => {
                  setCurrentTab('packs');
                  sound.playCardFlip();
                }}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
                  currentTab === 'packs'
                    ? 'bg-[#181B26] text-[#CCFF00] shadow-sm border border-[#2A2F42]'
                    : 'text-slate-400 hover:text-white hover:bg-[#12141C]'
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
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
                  currentTab === 'vault'
                    ? 'bg-[#181B26] text-[#CCFF00] shadow-sm border border-[#2A2F42]'
                    : 'text-slate-400 hover:text-white hover:bg-[#12141C]'
                }`}
              >
                <Package className="w-4 h-4 text-purple-400" />
                <span>Stash / Vault</span>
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
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
                  currentTab === 'leaderboard'
                    ? 'bg-[#181B26] text-[#CCFF00] shadow-sm border border-[#2A2F42]'
                    : 'text-slate-400 hover:text-white hover:bg-[#12141C]'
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
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg transition-all ${
                  currentTab === 'odds'
                    ? 'bg-[#181B26] text-[#CCFF00] shadow-sm border border-[#2A2F42]'
                    : 'text-slate-400 hover:text-white hover:bg-[#12141C]'
                }`}
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Fair Odds</span>
              </button>

              <button
                onClick={() => {
                  if (onOpenSupport) onOpenSupport();
                  sound.playCardFlip();
                }}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#12141C] transition-all"
                title="Support (support@pokeymint.com)"
              >
                <Mail className="w-4 h-4 text-[#CCFF00]" />
                <span className="hidden xl:inline">Support</span>
              </button>
            </nav>
          </div>

          {/* Zone 2: Promotional Free Pack Banner & Actions */}
          <div className="flex items-center gap-2.5 sm:gap-4 shrink-0">
            {/* Free Pack Eligibility Pill (Matches Lastpack Screenshot!) */}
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
              className={`hidden lg:flex items-center gap-2.5 border px-3 py-1.5 rounded-xl transition-all group ${
                currentUser?.hasClaimedFreePack
                  ? 'bg-[#12141D] border-white/10 opacity-60 cursor-default'
                  : 'bg-gradient-to-r from-purple-950/80 via-purple-900/60 to-indigo-950/80 border-purple-500/40 hover:border-purple-400 cursor-pointer shadow-md'
              }`}
            >
              <div className="flex flex-col text-left">
                <span className="text-[11px] font-black uppercase text-amber-300 tracking-wider leading-tight">
                  {currentUser?.hasClaimedFreePack ? 'FREE PACK' : 'FREE PACKS'}
                </span>
                <span className="text-[9px] font-bold text-white/90 group-hover:text-white flex items-center gap-1 leading-tight">
                  <span>
                    {currentUser?.hasClaimedFreePack
                      ? 'CLAIMED ✓'
                      : !currentUser
                      ? 'ON SIGNUP'
                      : 'READY TO RIP'}
                  </span>
                  {!currentUser?.hasClaimedFreePack && (
                    <ArrowRight className="w-2.5 h-2.5 text-[#CCFF00] group-hover:translate-x-0.5 transition-transform" />
                  )}
                </span>
              </div>
              <img
                src="/packs/pack-purple-explorer.png"
                alt="Free Pack"
                className={`w-7 h-9 object-contain drop-shadow transition-transform ${
                  currentUser?.hasClaimedFreePack ? 'grayscale opacity-50' : 'group-hover:scale-110'
                }`}
                onError={(e) => {
                  (e.target as HTMLElement).style.display = 'none';
                }}
              />
            </div>

            {/* Audio Toggle */}
            <button
              onClick={() => {
                onToggleMute();
                if (isMuted) sound.playCardFlip();
              }}
              title={isMuted ? 'Unmute Sound' : 'Mute Sound'}
              className="p-2 text-slate-400 hover:text-white hover:bg-[#141620] border border-transparent hover:border-slate-800 rounded-lg transition-colors hidden sm:block"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4 text-[#CCFF00]" />}
            </button>

            {/* Wallet & Balance (If Logged In) */}
            {currentUser ? (
              <>
                <div className="flex items-center bg-[#10121A] border border-[#222636] rounded-xl p-1 pl-2.5 shadow-inner">
                  <div className="flex items-center gap-1.5 mr-2">
                    <Coins className="w-3.5 h-3.5 text-[#CCFF00] shrink-0" />
                    <span className="font-mono text-xs md:text-sm font-extrabold text-white tabular-nums">
                      {coins.toLocaleString()}
                    </span>
                  </div>

                  <button
                    onClick={onOpenCoinStore}
                    className="lastpack-btn-lime text-[11px] font-black uppercase px-3 py-1.5 rounded-lg active:scale-95 shadow-md flex items-center gap-1"
                  >
                    <span>+ Deposit</span>
                  </button>
                </div>

                {/* Trainer Avatar */}
                <button
                  onClick={onOpenAuth}
                  title={`Trainer: ${currentUser.username} (${currentUser.id})`}
                  className="flex items-center gap-2 bg-[#12141D] hover:bg-[#1A1D2B] border border-[#242838] px-2.5 py-1.5 rounded-xl transition-all"
                >
                  <div className="w-6 h-6 rounded-md bg-[#CCFF00] text-black font-black text-[11px] flex items-center justify-center">
                    {currentUser.username.substring(0, 1).toUpperCase()}
                  </div>
                  <span className="hidden sm:inline text-xs font-bold text-white max-w-[80px] truncate">
                    {currentUser.username}
                  </span>
                </button>
              </>
            ) : (
              /* Log In & Join Now Buttons (Matches Lastpack Screenshot!) */
              <div className="flex items-center gap-2">
                <button
                  onClick={onOpenAuth}
                  className="flex items-center gap-1.5 bg-[#12141C] hover:bg-[#1A1D29] border border-[#242838] hover:border-slate-600 px-3.5 py-2 rounded-lg text-xs font-bold text-white uppercase tracking-wider transition-all"
                >
                  <LogIn className="w-3.5 h-3.5 text-slate-300" />
                  <span>Log In</span>
                </button>

                <button
                  onClick={onOpenAuth}
                  className="lastpack-btn-lime px-4 sm:px-5 py-2 rounded-lg text-xs font-black uppercase tracking-wider shadow-lg shadow-[#CCFF00]/20 active:scale-95"
                >
                  Join Now
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Mobile Navigation Tabs */}
        <div className="flex md:hidden items-center justify-around mt-2.5 pt-2 border-t border-[#1C1F2B] text-xs font-bold uppercase">
          <button
            onClick={() => setCurrentTab('packs')}
            className={`flex items-center gap-1 py-1 px-2.5 rounded-lg ${
              currentTab === 'packs' ? 'text-[#CCFF00] bg-[#161822]' : 'text-slate-400'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Packs</span>
          </button>

          <button
            onClick={() => setCurrentTab('vault')}
            className={`flex items-center gap-1 py-1 px-2.5 rounded-lg ${
              currentTab === 'vault' ? 'text-[#CCFF00] bg-[#161822]' : 'text-slate-400'
            }`}
          >
            <Package className="w-3.5 h-3.5" />
            <span>Stash ({vaultCount})</span>
          </button>

          <button
            onClick={() => setCurrentTab('leaderboard')}
            className={`flex items-center gap-1 py-1 px-2.5 rounded-lg ${
              currentTab === 'leaderboard' ? 'text-[#CCFF00] bg-[#161822]' : 'text-slate-400'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Ranks</span>
          </button>

          <button
            onClick={() => setCurrentTab('odds')}
            className={`flex items-center gap-1 py-1 px-2.5 rounded-lg ${
              currentTab === 'odds' ? 'text-[#CCFF00] bg-[#161822]' : 'text-slate-400'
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
