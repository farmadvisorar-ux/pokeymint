import React, { useState, useEffect } from 'react';
import { UserProfile, UserWallet, VaultCard } from '../types/pokemon';
import {
  loginUser,
  registerUser,
  requestPasswordReset,
  confirmPasswordReset,
  changeAccountEmail,
  changeAccountPassword,
  updateAccountUsername,
  getAccountEmailPrefs,
  setAccountEmailPrefs,
} from '../services/authService';
import { sound } from '../utils/audio';
import {
  X,
  User,
  Mail,
  Lock,
  ShieldCheck,
  Sparkles,
  LogIn,
  UserPlus,
  CheckCircle2,
  RefreshCw,
  KeyRound,
  ArrowLeft,
  Edit3,
  Bell,
} from 'lucide-react';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: UserProfile | null;
  onLoginSuccess: (
    profile: UserProfile,
    isNewSignup?: boolean,
    cloudWallet?: UserWallet,
    cloudVault?: VaultCard[]
  ) => void;
  onLogout: () => void;
  onProfileUpdated?: (profile: UserProfile) => void;
  initialResetLink?: { email: string; token: string } | null;
  onClearResetLink?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLoginSuccess,
  onLogout,
  onProfileUpdated,
  initialResetLink,
  onClearResetLink,
}) => {
  const [tab, setTab] = useState<'profile' | 'login' | 'signup' | 'reset'>(
    currentUser ? 'profile' : 'signup'
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [username, setUsername] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Password Reset Flow State
  const [resetStep, setResetStep] = useState<'request' | 'confirm'>('request');
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetLinkToken, setResetLinkToken] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');

  // Logged-In Profile Account Security Sub-Panel
  const [securityPanel, setSecurityPanel] = useState<'none' | 'email' | 'password' | 'username'>(
    'none'
  );
  const [secCurrentPassword, setSecCurrentPassword] = useState('');
  const [secNewEmail, setSecNewEmail] = useState('');
  const [secNewPassword, setSecNewPassword] = useState('');
  const [secConfirmPassword, setSecConfirmPassword] = useState('');
  const [secUsername, setSecUsername] = useState(currentUser?.username || '');
  const [emailDropsSubscribed, setEmailDropsSubscribed] = useState<boolean>(true);
  const [isTogglingEmailPrefs, setIsTogglingEmailPrefs] = useState<boolean>(false);

  // Handle incoming 1-click email reset link (?reset_token=...&email=...)
  useEffect(() => {
    if (initialResetLink && initialResetLink.token && initialResetLink.email) {
      setTab('reset');
      setResetStep('confirm');
      setResetEmail(initialResetLink.email);
      setResetLinkToken(initialResetLink.token);
      setResetCode('');
      setError(null);
      setSuccessMsg('Verified reset link detected! Choose your new password below.');
    }
  }, [initialResetLink]);

  useEffect(() => {
    if (currentUser?.username) {
      setSecUsername(currentUser.username);
    }
    if (isOpen && currentUser) {
      getAccountEmailPrefs().then((res) => {
        if (res.success && typeof res.subscribed === 'boolean') {
          setEmailDropsSubscribed(res.subscribed);
        }
      });
    }
  }, [currentUser?.username, currentUser?.id, isOpen]);

  if (!isOpen) return null;

  const resetMessages = () => {
    setError(null);
    setSuccessMsg(null);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    resetMessages();
    setIsSubmitting(true);

    try {
      const res = await loginUser(email, password);
      if (res.success && res.profile) {
        sound.playCoins();
        setSuccessMsg(`Welcome back, Trainer ${res.profile.username}!`);
        setTimeout(() => {
          setSuccessMsg(null);
          onLoginSuccess(res.profile!, false, res.wallet, res.vault);
          onClose();
        }, 600);
      } else {
        setError(res.error || 'Login failed. Please check your credentials.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    resetMessages();

    if (!email || !password) {
      setError('Please provide both email and password.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await registerUser(email, password, username);
      if (res.success && res.profile) {
        sound.playJackpot();
        setSuccessMsg('Account created! Launching your 1 Free Welcome Pack...');
        setTimeout(() => {
          setSuccessMsg(null);
          onLoginSuccess(res.profile!, true, res.wallet, res.vault);
          onClose();
        }, 650);
      } else {
        setError(res.error || 'Failed to create account.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    resetMessages();
    setIsSubmitting(true);

    try {
      const res = await requestPasswordReset(resetEmail);
      if (res.success) {
        sound.playCardSlide();
        setSuccessMsg(
          res.message || 'Check your inbox for your 6-digit password reset code and link.'
        );
        setResetStep('confirm');
      } else {
        setError(res.error || 'Could not send reset email.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    resetMessages();

    if (resetNewPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (resetNewPassword !== resetConfirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (!resetLinkToken && !resetCode.trim()) {
      setError('Please enter your 6-digit verification code.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await confirmPasswordReset({
        email: resetEmail,
        code: resetCode,
        token: resetLinkToken,
        newPassword: resetNewPassword,
      });

      if (res.success && res.profile) {
        sound.playCoins();
        setSuccessMsg(res.message || 'Password updated! Signing you in...');
        setResetCode('');
        setResetLinkToken('');
        setResetNewPassword('');
        setResetConfirmPassword('');
        if (onClearResetLink) onClearResetLink();
        setTimeout(() => {
          setSuccessMsg(null);
          onLoginSuccess(res.profile!, false, res.wallet, res.vault);
          setTab('profile');
          onClose();
        }, 700);
      } else {
        setError(res.error || 'Could not verify reset code.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangeEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    resetMessages();
    setIsSubmitting(true);

    try {
      const res = await changeAccountEmail(secCurrentPassword, secNewEmail);
      if (res.success && res.profile) {
        sound.playCoins();
        setSuccessMsg(res.message || 'Email address updated!');
        setSecCurrentPassword('');
        setSecNewEmail('');
        setSecurityPanel('none');
        if (onProfileUpdated) onProfileUpdated(res.profile);
      } else {
        setError(res.error || 'Failed to update email address.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    resetMessages();

    if (secNewPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (secNewPassword !== secConfirmPassword) {
      setError('New passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await changeAccountPassword(secCurrentPassword, secNewPassword);
      if (res.success) {
        sound.playCoins();
        setSuccessMsg(res.message || 'Password updated successfully!');
        setSecCurrentPassword('');
        setSecNewPassword('');
        setSecConfirmPassword('');
        setSecurityPanel('none');
      } else {
        setError(res.error || 'Failed to update password.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateUsername = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    resetMessages();
    setIsSubmitting(true);

    try {
      const res = await updateAccountUsername(secUsername);
      if (res.success && res.profile) {
        sound.playCoins();
        setSuccessMsg(res.message || 'Trainer username updated!');
        setSecurityPanel('none');
        if (onProfileUpdated) onProfileUpdated(res.profile);
      } else {
        setError(res.error || 'Failed to update username.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xl animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-md obsidian-modal-shell border-beam-emerald animate-modal-spring rounded-3xl overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-white/10 bg-black/40">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#CCFF00]/15 border border-[#CCFF00]/40 flex items-center justify-center text-[#CCFF00]">
              {tab === 'reset' ? <KeyRound className="w-4 h-4" /> : <User className="w-4 h-4" />}
            </div>
            <div>
              <h2 className="text-base font-black text-white uppercase tracking-tight font-display">
                {tab === 'reset' ? 'Reset Account Password' : 'Trainer Account'}
              </h2>
              <p className="text-[11px] text-slate-400">
                {tab === 'reset'
                  ? 'Email Recovery · 6-Digit Code & 1-Click Link'
                  : 'Cloud Card Vault & PokéCoins Wallet'}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher */}
        <div className="grid grid-cols-3 bg-black/60 border-b border-white/10 text-xs font-semibold">
          <button
            onClick={() => {
              setTab('profile');
              resetMessages();
            }}
            className={`py-2.5 border-b-2 transition-colors cursor-pointer ${
              tab === 'profile'
                ? 'border-[#CCFF00] text-[#CCFF00] bg-[#CCFF00]/5 font-bold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            My Profile
          </button>
          <button
            onClick={() => {
              setTab('login');
              resetMessages();
            }}
            className={`py-2.5 border-b-2 transition-colors cursor-pointer ${
              tab === 'login' || tab === 'reset'
                ? 'border-[#CCFF00] text-[#CCFF00] bg-[#CCFF00]/5 font-bold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            {tab === 'reset' ? 'Reset Password' : 'Log In'}
          </button>
          <button
            onClick={() => {
              setTab('signup');
              resetMessages();
            }}
            className={`py-2.5 border-b-2 transition-colors cursor-pointer ${
              tab === 'signup'
                ? 'border-[#CCFF00] text-[#CCFF00] bg-[#CCFF00]/5 font-bold'
                : 'border-transparent text-slate-400 hover:text-white'
            }`}
          >
            Sign Up
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-xs text-rose-200 leading-relaxed">
              {error}
            </div>
          )}

          {successMsg && (
            <div className="p-3 rounded-xl bg-emerald-950/80 border border-[#14F195]/50 text-xs text-emerald-200 flex items-start gap-2 leading-relaxed">
              <CheckCircle2 className="w-4 h-4 text-[#14F195] shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* TAB 1: Profile & Account Security */}
          {tab === 'profile' &&
            (currentUser ? (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-black/55 border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                      Active Trainer Pass
                    </span>
                    <span className="px-2 py-0.5 rounded bg-amber-500/15 border border-amber-400/35 text-amber-300 font-mono text-[11px] font-bold">
                      {currentUser.id}
                    </span>
                  </div>

                  <div className="flex items-center gap-3 pt-1">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-[#CCFF00] to-[#14F195] flex items-center justify-center text-slate-950 font-black text-lg shadow-md">
                      {currentUser.username.substring(0, 2).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="text-base font-bold text-white truncate">
                          {currentUser.username}
                        </h3>
                        {currentUser.role === 'admin' && (
                          <span className="px-1.5 py-0.2 rounded text-[9px] font-bold font-mono bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 font-mono truncate">
                        {currentUser.email}
                      </p>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-white/10 text-[11px] text-slate-400 flex items-center justify-between">
                    <span>Registered:</span>
                    <span className="text-slate-300">
                      {new Date(currentUser.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                {/* Self-Service Email, Password & Username Security Bar */}
                <div className="space-y-2.5">
                  <span className="text-[10px] font-black uppercase tracking-widest text-slate-400 block px-0.5">
                    Account &amp; Email Settings
                  </span>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        resetMessages();
                        setSecurityPanel(securityPanel === 'email' ? 'none' : 'email');
                      }}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        securityPanel === 'email'
                          ? 'bg-[#CCFF00]/15 border-[#CCFF00]/60 text-[#CCFF00]'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white hover:border-white/25'
                      }`}
                    >
                      <Mail className="w-3.5 h-3.5" />
                      <span>Email</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        resetMessages();
                        setSecurityPanel(securityPanel === 'password' ? 'none' : 'password');
                      }}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        securityPanel === 'password'
                          ? 'bg-[#CCFF00]/15 border-[#CCFF00]/60 text-[#CCFF00]'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white hover:border-white/25'
                      }`}
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>Password</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        resetMessages();
                        setSecurityPanel(securityPanel === 'username' ? 'none' : 'username');
                      }}
                      className={`py-2 px-2 rounded-xl border text-[11px] font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        securityPanel === 'username'
                          ? 'bg-[#CCFF00]/15 border-[#CCFF00]/60 text-[#CCFF00]'
                          : 'bg-white/[0.04] border-white/10 text-slate-300 hover:text-white hover:border-white/25'
                      }`}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Name</span>
                    </button>
                  </div>

                  {/* Change Email Form */}
                  {securityPanel === 'email' && (
                    <form
                      onSubmit={handleChangeEmail}
                      className="p-3.5 rounded-2xl bg-black/60 border border-white/15 space-y-3"
                    >
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-300">
                          New Email Address
                        </label>
                        <input
                          type="email"
                          required
                          value={secNewEmail}
                          onChange={(e) => setSecNewEmail(e.target.value)}
                          placeholder="new-email@example.com"
                          className="w-full bg-[#090B12] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-300">
                          Current Password (to confirm)
                        </label>
                        <input
                          type="password"
                          required
                          value={secCurrentPassword}
                          onChange={(e) => setSecCurrentPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-[#090B12] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 rounded-xl lastpack-btn-lime text-xs font-black uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                      >
                        {isSubmitting ? 'Updating Email...' : 'Save New Email'}
                      </button>
                    </form>
                  )}

                  {/* Change Password Form */}
                  {securityPanel === 'password' && (
                    <form
                      onSubmit={handleChangePassword}
                      className="p-3.5 rounded-2xl bg-black/60 border border-white/15 space-y-3"
                    >
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-300">
                          Current Password
                        </label>
                        <input
                          type="password"
                          required
                          value={secCurrentPassword}
                          onChange={(e) => setSecCurrentPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-[#090B12] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-300">
                          New Password (min 6 chars)
                        </label>
                        <input
                          type="password"
                          required
                          value={secNewPassword}
                          onChange={(e) => setSecNewPassword(e.target.value)}
                          placeholder="New password"
                          className="w-full bg-[#090B12] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-300">
                          Confirm New Password
                        </label>
                        <input
                          type="password"
                          required
                          value={secConfirmPassword}
                          onChange={(e) => setSecConfirmPassword(e.target.value)}
                          placeholder="Repeat new password"
                          className="w-full bg-[#090B12] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 rounded-xl lastpack-btn-lime text-xs font-black uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                      >
                        {isSubmitting ? 'Updating Password...' : 'Update Password'}
                      </button>
                    </form>
                  )}

                  {/* Edit Username Form */}
                  {securityPanel === 'username' && (
                    <form
                      onSubmit={handleUpdateUsername}
                      className="p-3.5 rounded-2xl bg-black/60 border border-white/15 space-y-3"
                    >
                      <div className="space-y-1">
                        <label className="text-[11px] font-bold text-slate-300">
                          New Trainer Handle
                        </label>
                        <input
                          type="text"
                          required
                          minLength={2}
                          maxLength={28}
                          value={secUsername}
                          onChange={(e) => setSecUsername(e.target.value)}
                          placeholder="Trainer handle"
                          className="w-full bg-[#090B12] border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                        />
                      </div>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full py-2.5 rounded-xl lastpack-btn-lime text-xs font-black uppercase tracking-wider disabled:opacity-50 cursor-pointer"
                      >
                        {isSubmitting ? 'Saving...' : 'Save Trainer Name'}
                      </button>
                    </form>
                  )}

                  {/* Twice-Weekly Vault Drops & Follow-Up Email Subscription Toggle */}
                  <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Bell className="w-4 h-4 text-[#CCFF00] shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-[11px] font-bold text-white">
                          Twice-Weekly Vault Drops &amp; Alerts
                        </div>
                        <div className="text-[10px] text-slate-400 leading-snug">
                          Tuesday Vault Report, Friday Night Rips &amp; collector reminders
                        </div>
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={isTogglingEmailPrefs}
                      onClick={async () => {
                        setIsTogglingEmailPrefs(true);
                        resetMessages();
                        const next = !emailDropsSubscribed;
                        const res = await setAccountEmailPrefs(next);
                        setIsTogglingEmailPrefs(false);
                        if (res.success) {
                          sound.playCardFlip();
                          setEmailDropsSubscribed(Boolean(res.subscribed));
                          setSuccessMsg(
                            res.message ||
                              (next
                                ? 'Subscribed to Tuesday & Friday Vault drops!'
                                : 'Unsubscribed from promotional emails.')
                          );
                        } else {
                          setError(res.error || 'Could not update email preferences.');
                        }
                      }}
                      className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0 transition-all cursor-pointer border ${
                        emailDropsSubscribed
                          ? 'bg-[#14F195]/15 border-[#14F195]/50 text-[#14F195] hover:bg-[#14F195]/25'
                          : 'bg-white/[0.05] border-white/15 text-slate-400 hover:text-white'
                      }`}
                    >
                      {isTogglingEmailPrefs
                        ? '...'
                        : emailDropsSubscribed
                        ? 'Subscribed ✓'
                        : 'Paused'}
                    </button>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] text-slate-400 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#14F195] shrink-0 mt-0.5" />
                  <span>
                    Your card vault and PokéCoin balance are cloud-synced under Trainer ID{' '}
                    <strong className="text-white font-mono">{currentUser.id}</strong>.
                  </span>
                </div>

                <button
                  onClick={() => {
                    onLogout();
                    setTab('login');
                  }}
                  className="w-full py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  Log Out of Trainer Account
                </button>
              </div>
            ) : (
              <div className="text-center py-6 space-y-4">
                <div className="w-12 h-12 rounded-xl bg-[#CCFF00]/15 border border-[#CCFF00]/30 text-[#CCFF00] flex items-center justify-center mx-auto">
                  <LogIn className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Sign In to Your Account</h3>
                  <p className="text-xs text-slate-400 mt-1">
                    Log in or register a new trainer pass to access your cloud vault and rip packs.
                  </p>
                </div>
                <div className="flex gap-2 justify-center pt-2">
                  <button
                    onClick={() => setTab('login')}
                    className="px-4 py-2 text-xs font-black uppercase lastpack-btn-lime rounded-xl cursor-pointer"
                  >
                    Log In
                  </button>
                  <button
                    onClick={() => setTab('signup')}
                    className="px-4 py-2 text-xs font-bold bg-white/[0.08] hover:bg-white/[0.14] text-white rounded-xl cursor-pointer"
                  >
                    Create Account
                  </button>
                </div>
              </div>
            ))}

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
                    placeholder="trainer@pokeymint.com"
                    className="w-full bg-black/60 border border-white/15 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#CCFF00]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-300">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      resetMessages();
                      setResetEmail(email);
                      setResetStep('request');
                      setTab('reset');
                    }}
                    className="text-[11px] font-bold text-[#CCFF00] hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full bg-black/60 border border-white/15 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#CCFF00]"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl lastpack-btn-lime disabled:opacity-60 font-black text-xs uppercase tracking-wider shadow-lg shadow-[#CCFF00]/20 transition-all active:scale-95 cursor-pointer"
              >
                {isSubmitting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
                <span>{isSubmitting ? 'Signing In...' : 'Log In to Account'}</span>
              </button>
            </form>
          )}

          {/* TAB 2B: Password & Email Recovery Flow */}
          {tab === 'reset' && (
            <div className="space-y-4">
              {resetStep === 'request' ? (
                <form onSubmit={handleRequestReset} className="space-y-3.5">
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Enter the email address registered to your PokéMint account and we&apos;ll send a{' '}
                    <strong className="text-[#CCFF00]">6-digit recovery code</strong> and 1-click
                    reset link.
                  </p>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-300">
                      Registered Account Email
                    </label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={resetEmail}
                        onChange={(e) => setResetEmail(e.target.value)}
                        placeholder="you@example.com"
                        className="w-full bg-black/60 border border-white/15 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#CCFF00]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl lastpack-btn-lime disabled:opacity-60 font-black text-xs uppercase tracking-wider shadow-lg shadow-[#CCFF00]/20 active:scale-95 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <Mail className="w-4 h-4" />
                    )}
                    <span>{isSubmitting ? 'Sending Reset Email...' : 'Send Reset Code & Link'}</span>
                  </button>

                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        resetMessages();
                        setTab('login');
                      }}
                      className="text-slate-400 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to Log In</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        resetMessages();
                        setResetStep('confirm');
                      }}
                      className="text-[#14F195] hover:underline font-semibold cursor-pointer"
                    >
                      Already have a code? →
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleConfirmReset} className="space-y-3.5">
                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-300">Account Email</label>
                    <input
                      type="email"
                      required
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full bg-black/60 border border-white/15 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                    />
                  </div>

                  {resetLinkToken ? (
                    <div className="p-2.5 rounded-xl bg-[#14F195]/10 border border-[#14F195]/40 text-[11px] text-[#14F195] flex items-center gap-2">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>1-click reset link token verified. Choose a new password below.</span>
                    </div>
                  ) : (
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-300">
                        6-Digit Reset Code
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={resetCode}
                        onChange={(e) => setResetCode(e.target.value.replace(/[^0-9]/g, ''))}
                        placeholder="Enter 6-digit code"
                        className="w-full bg-black/70 border border-[#CCFF00]/40 rounded-xl px-3 py-2.5 text-center font-mono text-base font-black tracking-[0.4em] text-[#CCFF00] placeholder-slate-600 focus:outline-none focus:border-[#CCFF00]"
                      />
                    </div>
                  )}

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-300">New Password</label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={resetNewPassword}
                        onChange={(e) => setResetNewPassword(e.target.value)}
                        placeholder="At least 6 characters"
                        className="w-full bg-black/60 border border-white/15 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-semibold text-slate-300">
                      Confirm New Password
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="password"
                        required
                        minLength={6}
                        value={resetConfirmPassword}
                        onChange={(e) => setResetConfirmPassword(e.target.value)}
                        placeholder="Repeat new password"
                        className="w-full bg-black/60 border border-white/15 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white focus:outline-none focus:border-[#CCFF00]"
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full flex items-center justify-center gap-2 py-3 rounded-xl lastpack-btn-lime disabled:opacity-60 font-black text-xs uppercase tracking-wider shadow-lg shadow-[#CCFF00]/20 active:scale-95 cursor-pointer"
                  >
                    {isSubmitting ? (
                      <RefreshCw className="w-4 h-4 animate-spin" />
                    ) : (
                      <KeyRound className="w-4 h-4" />
                    )}
                    <span>{isSubmitting ? 'Updating Password...' : 'Reset Password & Sign In'}</span>
                  </button>

                  <div className="flex items-center justify-between pt-1 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        resetMessages();
                        setResetLinkToken('');
                        setResetStep('request');
                      }}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      Resend Reset Code
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        resetMessages();
                        setTab('login');
                      }}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      Back to Log In
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {/* TAB 3: Sign Up */}
          {tab === 'signup' && (
            <form onSubmit={handleSignup} className="space-y-3.5">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-300">
                  Trainer Name / Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. RedChampion"
                    className="w-full bg-black/60 border border-white/15 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#CCFF00]"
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
                    className="w-full bg-black/60 border border-white/15 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#CCFF00]"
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
                    className="w-full bg-black/60 border border-white/15 rounded-xl pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-600 focus:outline-none focus:border-[#CCFF00]"
                  />
                </div>
              </div>

              <div className="p-3 rounded-xl bg-purple-950/40 border border-purple-500/35 text-[11px] text-purple-200 flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#CCFF00] shrink-0" />
                <span>
                  New trainers instantly unlock <strong>1 Free Starter Welcome Pack</strong> upon
                  registration!
                </span>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl lastpack-btn-lime disabled:opacity-60 font-black text-xs uppercase tracking-wider shadow-lg shadow-[#CCFF00]/20 transition-all active:scale-95 cursor-pointer"
              >
                {isSubmitting ? (
                  <RefreshCw className="w-4 h-4 animate-spin" />
                ) : (
                  <UserPlus className="w-4 h-4" />
                )}
                <span>{isSubmitting ? 'Creating Account...' : 'Join Now & Claim Free Pack'}</span>
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
