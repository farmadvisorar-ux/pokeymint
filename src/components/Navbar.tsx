import React, { useState } from 'react';
import {
  Sparkles,
  Coins,
  Volume2,
  VolumeX,
  ShieldCheck,
  Flame,
  BookOpen,
  Layers,
  Trophy,
  TrendingUp,
  User,
  ShieldAlert,
  Lock,
  LogIn,
} from 'lucide-react';
import { sound } from '../utils/audio';
import { UserProfile } from '../types/pokemon';
import { isAdminSessionActive, verifyAdminPasskey, ADMIN_MASTER_PASSKEY } from '../services/adminService';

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
}) => {
  const [isAdminAuthModalOpen, setIsAdminAuthModalOpen] = useState<boolean>(false);
  const [adminPasskeyInput, setAdminPasskeyInput] = useState<string>('');
  const [adminAuthError, setAdminAuthError] = useState<string | null>(null);

  const handleAdminClick = () => {
    sound.playCardFlip();
    if (isAdminSessionActive() || currentUser?.role === 'admin') {
      setCurrentTab('admin');
    } else {
      setAdminPasskeyInput('');
      setAdminAuthError(null);
      setIsAdminAuthModalOpen(true);
    }
  };

  const handleVerifyPasskey = (e: React.FormEvent) => {
    e.preventDefault();
    if (verifyAdminPasskey(adminPasskeyInput)) {
      sound.playCoins();
      setIsAdminAuthModalOpen(false);
      setCurrentTab('admin');
    } else {
      setAdminAuthError('Invalid Admin Passkey. Access Denied.');
    }
  };

  return (
    <>
      <header className="sticky top-0 z-40 bg-slate-950/90 backdrop-blur-md border-b border-slate-800/80 px-4 md:px-8 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 md:gap-6">
          {/* Zone 1: Brand Wordmark */}
          <div
            onClick={() => setCurrentTab('packs')}
            className="flex items-center gap-2.5 cursor-pointer whitespace-nowrap shrink-0 group"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 via-rose-500 to-indigo-600 p-[1.5px] shadow-lg shadow-rose-950/40 group-hover:scale-105 transition-transform duration-200">
              <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                <Sparkles className="w-4 h-4 text-amber-400 animate-pulse" />
              </div>
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-black tracking-tight text-white font-display">
                Poké<span className="text-amber-400">Mint</span>
              </span>
            </div>
          </div>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden md:flex items-center gap-1 lg:gap-1.5 text-sm font-medium">
            <button
              onClick={() => {
                setCurrentTab('packs');
                sound.playCardFlip();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                currentTab === 'packs'
                  ? 'bg-slate-800 text-amber-400 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <Flame className="w-4 h-4" />
              <span>Booster Packs</span>
            </button>

            <button
              onClick={() => {
                setCurrentTab('leaderboard');
                sound.playCardFlip();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                currentTab === 'leaderboard'
                  ? 'bg-amber-500/15 border border-amber-500/40 text-amber-300 font-bold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Leaderboard</span>
            </button>

            <button
              onClick={() => {
                setCurrentTab('vault');
                sound.playCardFlip();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                currentTab === 'vault'
                  ? 'bg-slate-800 text-amber-400 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Digital Vault</span>
              {vaultCount > 0 && (
                <span className="ml-1 text-xs px-1.5 py-0.2 rounded bg-slate-700/80 text-amber-300 font-mono">
                  {vaultCount}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                setCurrentTab('explorer');
                sound.playCardFlip();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                currentTab === 'explorer'
                  ? 'bg-slate-800 text-amber-400 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <Layers className="w-4 h-4" />
              <span>TCG Explorer</span>
            </button>

            <button
              onClick={() => {
                setCurrentTab('odds');
                sound.playCardFlip();
              }}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap ${
                currentTab === 'odds'
                  ? 'bg-slate-800 text-amber-400 font-semibold'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900/60'
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Drop Odds</span>
            </button>

            {/* Admin Backend Panel Button */}
            <button
              onClick={handleAdminClick}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap border ${
                currentTab === 'admin'
                  ? 'bg-rose-500/20 border-rose-500/60 text-rose-300 font-bold'
                  : 'border-slate-800 text-slate-400 hover:text-rose-300 hover:bg-slate-900/60'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-rose-400" />
              <span>Admin Panel</span>
            </button>
          </nav>

          {/* Zone 3: TCG Funds, Coin Wallet, & Trainer Profile */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Audio toggle button */}
            <button
              onClick={() => {
                onToggleMute();
                if (isMuted) sound.playCardFlip();
              }}
              title={isMuted ? 'Unmute Sound FX' : 'Mute Sound FX'}
              className="p-2 text-slate-400 hover:text-white hover:bg-slate-900 rounded-lg transition-colors hidden sm:block"
            >
              {isMuted ? <VolumeX className="w-4 h-4 text-slate-500" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            </button>

            {/* TCG Funds Display */}
            <div
              onClick={() => setCurrentTab('leaderboard')}
              title="Your TCG Funds Portfolio - Click to view Global Leaderboard"
              className="hidden lg:flex items-center gap-1.5 bg-emerald-950/40 border border-emerald-500/30 hover:border-emerald-500/60 rounded-xl px-2.5 py-1.5 cursor-pointer transition-colors"
            >
              <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              <div className="flex flex-col text-left">
                <span className="text-[9px] text-slate-400 leading-tight font-semibold">TCG FUNDS</span>
                <span className="font-mono text-xs font-bold text-emerald-400 leading-tight">
                  ${tcgFunds.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Coin Balance & Deposit Button */}
            <div className="flex items-center bg-slate-900/90 border border-slate-800 rounded-xl p-1 pl-2.5 shadow-inner">
              <div className="flex items-center gap-1.5 mr-2">
                <Coins className="w-4 h-4 text-amber-400 shrink-0" />
                <span className="font-mono text-xs md:text-sm font-bold text-amber-300 tabular-nums">
                  {coins.toLocaleString()}
                </span>
              </div>

              <button
                onClick={onOpenCoinStore}
                className="flex items-center gap-1 bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-[11px] md:text-xs px-2.5 py-1.5 rounded-lg shadow transition-all duration-150 active:scale-95 whitespace-nowrap"
              >
                <span>+ Deposit</span>
              </button>
            </div>

            {/* Trainer Account / Profile Button */}
            {currentUser && onOpenAuth ? (
              <button
                onClick={onOpenAuth}
                title={`Trainer Account: ${currentUser.username} (${currentUser.id})`}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 px-2 py-1.5 rounded-xl transition-all duration-150"
              >
                <div className="w-6 h-6 rounded-lg bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-slate-950 font-black text-[10px]">
                  {currentUser.username.substring(0, 1).toUpperCase()}
                </div>
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-[11px] font-bold text-slate-200 leading-tight truncate max-w-[75px]">
                    {currentUser.username}
                  </span>
                  <span className="text-[9px] font-mono text-amber-400/90 leading-tight">
                    {currentUser.id}
                  </span>
                </div>
              </button>
            ) : onOpenAuth ? (
              <button
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-bold text-white transition-all shadow-sm"
              >
                <LogIn className="w-3.5 h-3.5 text-amber-400" />
                <span>Log In</span>
              </button>
            ) : null}
          </div>
        </div>

        {/* Mobile navigation tab row */}
        <div className="flex md:hidden items-center justify-around mt-2.5 pt-2 border-t border-slate-800/60 text-xs">
          <button
            onClick={() => setCurrentTab('packs')}
            className={`flex items-center gap-1 py-1 px-2 rounded ${
              currentTab === 'packs' ? 'text-amber-400 font-bold bg-slate-900' : 'text-slate-400'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Packs</span>
          </button>

          <button
            onClick={() => setCurrentTab('leaderboard')}
            className={`flex items-center gap-1 py-1 px-2 rounded ${
              currentTab === 'leaderboard' ? 'text-amber-400 font-bold bg-slate-900' : 'text-slate-400'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Ranks</span>
          </button>

          <button
            onClick={() => setCurrentTab('vault')}
            className={`flex items-center gap-1 py-1 px-2 rounded ${
              currentTab === 'vault' ? 'text-amber-400 font-bold bg-slate-900' : 'text-slate-400'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Vault ({vaultCount})</span>
          </button>

          <button
            onClick={() => setCurrentTab('explorer')}
            className={`flex items-center gap-1 py-1 px-2 rounded ${
              currentTab === 'explorer' ? 'text-amber-400 font-bold bg-slate-900' : 'text-slate-400'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Explorer</span>
          </button>

          <button
            onClick={handleAdminClick}
            className={`flex items-center gap-1 py-1 px-2 rounded ${
              currentTab === 'admin' ? 'text-rose-400 font-bold bg-slate-900' : 'text-slate-400'
            }`}
          >
            <ShieldAlert className="w-3.5 h-3.5 text-rose-400" />
            <span>Admin</span>
          </button>
        </div>
      </header>

      {/* Admin Passkey Verification Modal */}
      {isAdminAuthModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-rose-500/50 rounded-2xl max-w-sm w-full p-6 shadow-2xl relative">
            <div className="w-12 h-12 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-400 flex items-center justify-center mx-auto mb-3">
              <Lock className="w-6 h-6" />
            </div>

            <h3 className="text-center font-bold text-white text-base">Admin Panel Security</h3>
            <p className="text-center text-xs text-slate-400 mt-1 mb-4">
              Enter the platform administrator master passkey to access backend controls.
            </p>

            <form onSubmit={handleVerifyPasskey} className="space-y-3">
              <div>
                <input
                  type="password"
                  placeholder="Master Passkey..."
                  value={adminPasskeyInput}
                  onChange={(e) => {
                    setAdminPasskeyInput(e.target.value);
                    setAdminAuthError(null);
                  }}
                  className="w-full bg-slate-950 border border-slate-700 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono focus:border-rose-400 focus:outline-none"
                  autoFocus
                />
              </div>

              {adminAuthError && (
                <div className="text-xs text-rose-400 font-medium text-center">
                  {adminAuthError}
                </div>
              )}

              <div className="p-2 rounded bg-slate-950/70 border border-slate-800 text-[11px] text-slate-400 text-center">
                Operator Passkey:{' '}
                <code className="text-amber-400 font-bold font-mono">POKEMINT_ADMIN_2026</code>
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAdminAuthModalOpen(false)}
                  className="flex-1 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 rounded-xl"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-xl shadow-lg"
                >
                  Authenticate
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
