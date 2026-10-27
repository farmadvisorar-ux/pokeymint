import React, { useState } from 'react';
import { UserProfile } from '../types/pokemon';
import { loginUser, registerUser, getStoredAccounts } from '../services/authService';
import { sound } from '../utils/audio';
import { X, User, Mail, Lock, ShieldCheck, Sparkles, LogIn, UserPlus, CheckCircle2 } from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  onLoginSuccess: (profile: UserProfile) => void;
  onLogout: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLoginSuccess,
  onLogout,
}) => {
  const [tab, setTab] = useState<'profile' | 'login' | 'signup'>(currentUser ? 'profile' : 'login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const accounts = getStoredAccounts();

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = loginUser(email, password);
    if (res.success && res.profile) {
      sound.playCoins();
      setSuccessMsg(`Welcome back, Trainer ${res.profile.username}!`);
      setTimeout(() => {
        onLoginSuccess(res.profile!);
        onClose();
      }, 700);
    } else {
      setError(res.error || 'Login failed. Please check your credentials.');
    }
  };

  const handleSignup = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }
    const res = registerUser(email, password, username);
    if (res.success && res.profile) {
      sound.playJackpot();
      setSuccessMsg(`Account created! Assigned Trainer ID: ${res.profile.id}`);
      setTimeout(() => {
        onLoginSuccess(res.profile!);
        onClose();
      }, 900);
    } else {
      setError(res.error || 'Failed to create account.');
    }
  };

  const handleQuickSwitch = (accountEmail: string, pass: string) => {
    setError(null);
    const res = loginUser(accountEmail, pass);
    if (res.success && res.profile) {
      sound.playCardFlip();
      onLoginSuccess(res.profile);
      setTab('profile');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-800/80 bg-slate-950/50">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <User className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white font-display">Trainer Account</h2>
              <p className="text-[11px] text-slate-400">Virtual Card Inventory & PokéCoins Wallet</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 bg-slate-950 border-b border-slate-800 text-xs font-semibold">
          <button
            onClick={() => {
              setTab('profile');
              setError(null);
            }}
            className={`py-2.5 border-b-2 transition-colors ${
              tab === 'profile'
                ? 'border-amber-400 text-amber-300 bg-amber-500/5 font-bold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            My Profile
          </button>
          <button
            onClick={() => {
              setTab('login');
              setError(null);
            }}
            className={`py-2.5 border-b-2 transition-colors ${
              tab === 'login'
                ? 'border-amber-400 text-amber-300 bg-amber-500/5 font-bold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Log In
          </button>
          <button
            onClick={() => {
              setTab('signup');
              setError(null);
            }}
            className={`py-2.5 border-b-2 transition-colors ${
              tab === 'signup'
                ? 'border-amber-400 text-amber-300 bg-amber-500/5 font-bold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4">
          {error && (
            <div className="p-3 rounded-xl bg-red-950/80 border border-red-800 text-xs text-red-300">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-950/80 border border-emerald-800 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: Profile View */}
          {tab === 'profile' && (
            currentUser ? (
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                      Active Trainer Pass
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/30 text-amber-300 font-mono text-[11px] font-bold">
                      {currentUser.id}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-amber-500 to-rose-500 flex items-center justify-center text-slate-950 font-black text-lg shadow-md">
                      {currentUser.username.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-base font-bold text-white">{currentUser.username}</h3>
                        {currentUser.role === 'admin' && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 font-mono">{currentUser.email}</p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-800/80 text-[11px] text-slate-400 flex items-center justify-between">
                    <span>Registered:</span>
                    <span className="text-slate-300">
                      {new Date(currentUser.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Legal Notice */}
                <div className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/60 text-[11px] text-slate-400 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    Your virtual card binder and PokéCoin balance are authenticated and secured under Trainer ID{' '}
                    <strong className="text-white font-mono">{currentUser.id}</strong>.
                  </span>
                </div>

                {/* Switch Account */}
                {accounts.length > 1 && (
                  <div className="space-y-2 pt-2">
                    <span className="text-xs font-semibold text-slate-400 block">
                      Switch Account:
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {accounts.map((acc) => (
                        <button
                          key={acc.profile.id}
                          onClick={() => handleQuickSwitch(acc.profile.email, acc.passwordHash)}
                          className={`p-2.5 rounded-xl border text-left transition-all ${
                            currentUser?.id === acc.profile.id
                              ? 'border-amber-400 bg-amber-500/10 text-white'
                              : 'border-slate-800 bg-slate-950 hover:border-slate-700 text-slate-300'
                          }`}
                        >
                          <span className="block text-xs font-bold truncate">{acc.profile.username}</span>
                          <span className="block text-[10px] text-slate-400 font-mono">{acc.profile.id}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  onClick={() => {
                    onLogout();
                    setTab('login');
                  }}
                  className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors"
                >
                  Log Out of Trainer Account
                </button>
              </div>
            ) : (
              <div className="text-center py-6 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto">
                  <LogIn className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Sign In to Your Account</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Log in or register a new trainer pass to access your card vault and rip packs.
                  </p>
                </div>
                <div className="flex gap-2 justify-center pt-2">
                  <button
                    onClick={() => setTab('login')}
                    className="px-4 py-2 text-xs font-bold bg-amber-500 text-slate-950 rounded-xl"
                  >
                    Log In
                  </button>
                  <button
                    onClick={() => setTab('signup')}
                    className="px-4 py-2 text-xs font-bold bg-slate-800 hover:bg-slate-700 text-white rounded-xl"
                  >
                    Create Account
                  </button>
                </div>
              </div>
            )
          )}

          {/* TAB 2: Log In */}
          {tab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Trainer Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="trainer@pokemint.io"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg transition-transform active:scale-95"
              >
                <LogIn className="w-4 h-4" />
                <span>Log In to PokéMint</span>
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setEmail('trainer@pokemint.io');
                    setPassword('trainer123');
                  }}
                  className="text-[11px] text-amber-400/80 hover:text-amber-300 underline"
                >
                  Use Demo Login (AshKetchum)
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: Sign Up */}
          {tab === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Trainer Name / Username</label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. RedChampion"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Email Address</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="newtrainer@example.com"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">Create Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 6 characters"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-amber-400"
                  />
                </div>
              </div>

              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-[11px] text-amber-300 flex items-center gap-2">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>New accounts receive 35,000 Welcome PokéCoins (enough for 2 full $15 packs) + unique Trainer ID!</span>
              </div>

              <button
                type="submit"
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs shadow-lg transition-transform active:scale-95"
              >
                <UserPlus className="w-4 h-4" />
                <span>Create Trainer Account</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
