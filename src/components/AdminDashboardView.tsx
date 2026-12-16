import React, { useState, useEffect } from 'react';
import {
  ShieldAlert,
  Settings,
  Users,
  ReceiptText,
  DollarSign,
  Coins,
  Package,
  TrendingUp,
  Save,
  RotateCcw,
  Search,
  CheckCircle2,
  AlertTriangle,
  Download,
  Flame,
  ExternalLink,
  RefreshCw,
  Database,
  KeyRound,
  Mail,
  Copy,
} from 'lucide-react';
import {
  AdminEconomySettings,
  AuditLedgerEntry,
  UserProfile,
  PaymentGatewaySettings,
  CryptoGatewaySettings,
} from '../types/pokemon';
import {
  getAdminSettings,
  DEFAULT_ADMIN_SETTINGS,
  getAuditLedger,
  getAllUsersAdminSummary,
  adminAdjustUserBalance,
  UserAdminSummary,
  revokeAdminSession,
  getPaymentGatewaySettings,
  savePaymentGatewaySettings,
  getCryptoGatewaySettings,
  testGatewayHandshake,
  fetchCloudAdminState,
  saveCloudPlatformSettings,
  clearCloudAuditLedger,
  adminGenerateResetCode,
  adminSetUserPassword,
  adminUpdateUserEmail,
  CloudStorageStatus,
} from '../services/adminService';
import { sound } from '../utils/audio';
import { AdminEmailCampaignsPanel } from './AdminEmailCampaignsPanel';

interface AdminDashboardViewProps {
  onExitAdmin: () => void;
  currentUser: UserProfile | null;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  onExitAdmin,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<
    'overview' | 'economy' | 'users' | 'ledger' | 'gateways' | 'emails'
  >('overview');
  const [settings, setSettings] = useState<AdminEconomySettings>(() => getAdminSettings());
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [users, setUsers] = useState<UserAdminSummary[]>(() => getAllUsersAdminSummary());
  const [ledger, setLedger] = useState<AuditLedgerEntry[]>(() => getAuditLedger());
  const [storageStatus, setStorageStatus] = useState<CloudStorageStatus | null>(null);
  const [emailProviderConfigured, setEmailProviderConfigured] = useState<boolean>(true);
  const [liveSolPrice, setLiveSolPrice] = useState<number>(58.0);
  const [isSyncingCloud, setIsSyncingCloud] = useState<boolean>(false);

  const [userSearch, setUserSearch] = useState<string>('');
  const [ledgerFilter, setLedgerFilter] = useState<
    'all' | 'deposit' | 'signup' | 'pack_rip' | 'sellback' | 'admin_grant'
  >('all');
  const [ledgerSearch, setLedgerSearch] = useState<string>('');

  // Exclusive Solana (SOL) Gateway Settings
  const [gatewaySettings, setGatewaySettings] = useState<PaymentGatewaySettings>(() =>
    getPaymentGatewaySettings()
  );
  const [cryptoSettings, setCryptoSettings] = useState<CryptoGatewaySettings>(() =>
    getCryptoGatewaySettings()
  );
  const [gatewayFeedback, setGatewayFeedback] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);
  const [testingGateway, setTestingGateway] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    message: string;
  } | null>(null);

  // Selected user for coin adjustment modal
  const [selectedUserForCoins, setSelectedUserForCoins] = useState<UserAdminSummary | null>(null);
  const [coinAdjustmentAmount, setCoinAdjustmentAmount] = useState<string>('25000');
  const [coinAdjustmentReason, setCoinAdjustmentReason] = useState<string>(
    'Promotional deposit credit'
  );
  const [adjustActionType, setAdjustActionType] = useState<'grant' | 'deduct'>('grant');
  const [isAdjustingCoins, setIsAdjustingCoins] = useState<boolean>(false);
  const [adjustMessage, setAdjustMessage] = useState<{ text: string; error?: boolean } | null>(
    null
  );

  // Selected user for Account Recovery (Reset Password / Change Email / Generate Code)
  const [selectedUserForRecovery, setSelectedUserForRecovery] =
    useState<UserAdminSummary | null>(null);
  const [recoveryMode, setRecoveryMode] = useState<'code' | 'password' | 'email'>('code');
  const [recoveryPasswordInput, setRecoveryPasswordInput] = useState<string>('');
  const [recoveryEmailInput, setRecoveryEmailInput] = useState<string>('');
  const [recoveryBusy, setRecoveryBusy] = useState<boolean>(false);
  const [generatedResetInfo, setGeneratedResetInfo] = useState<{
    code: string;
    resetLink: string;
    emailSent?: boolean;
  } | null>(null);
  const [recoveryFeedback, setRecoveryFeedback] = useState<{
    text: string;
    error?: boolean;
  } | null>(null);

  const syncFromCloud = async () => {
    setIsSyncingCloud(true);
    try {
      const cloud = await fetchCloudAdminState();
      if (cloud.success) {
        if (cloud.storageStatus) setStorageStatus(cloud.storageStatus);
        if ((cloud as any).emailStatus) {
          setEmailProviderConfigured(Boolean((cloud as any).emailStatus.configured));
        }
        if (cloud.solPriceUsd) setLiveSolPrice(cloud.solPriceUsd);
        if (cloud.settings) {
          const { solTreasuryAddress, ...econ } = cloud.settings;
          setSettings((prev) => ({ ...prev, ...econ }));
          if (solTreasuryAddress) {
            setCryptoSettings({ SOL: solTreasuryAddress });
          }
        }
        if (Array.isArray(cloud.users)) setUsers(cloud.users);
        if (Array.isArray(cloud.ledger)) setLedger(cloud.ledger);
      }
    } finally {
      setIsSyncingCloud(false);
    }
  };

  useEffect(() => {
    syncFromCloud();
    const interval = setInterval(syncFromCloud, 20_000);
    return () => clearInterval(interval);
  }, []);

  // Save SOL Gateway Settings to Cloud DB
  const handleSaveCryptoGateway = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const res = await saveCloudPlatformSettings(settings, cryptoSettings.SOL);
    if (!res.success) {
      setGatewayFeedback({
        text: res.error || 'Failed to save SOL wallet address.',
        error: true,
      });
      return;
    }

    savePaymentGatewaySettings({
      ...gatewaySettings,
      crypto: cryptoSettings,
    });
    sound.playCoins();
    setGatewayFeedback({
      text: 'Official Solana (SOL) Treasury Receiving Wallet saved to Cloud DB!',
      error: false,
    });
    syncFromCloud();
    setTimeout(() => setGatewayFeedback(null), 4000);
  };

  // Run Live Solana Mainnet RPC Handshake
  const handleRunCryptoHandshake = async () => {
    setTestingGateway(true);
    setTestResult(null);
    try {
      const res = await testGatewayHandshake();
      setTestResult(res);
      if (res.success) {
        sound.playCoins();
      } else {
        sound.playCardFlip();
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err?.message || 'Handshake test failed',
      });
    } finally {
      setTestingGateway(false);
    }
  };

  // Save economy settings to Cloud DB
  const handleSaveSettings = async () => {
    const validated: AdminEconomySettings = {
      ...settings,
      minPackCostCoins: Math.max(15000, Number(settings.minPackCostCoins) || 15000),
      minDepositUsd: Math.max(25.0, Number(settings.minDepositUsd) || 25.0),
      houseProfitMarginPercent: Math.min(
        99,
        Math.max(80, Number(settings.houseProfitMarginPercent) || 92)
      ),
      maxPullValueUsd: Math.min(
        5275000.0,
        Math.max(5.0, Number(settings.maxPullValueUsd) || 5275000.0)
      ),
      topHitCardOdds: Math.max(50, Number(settings.topHitCardOdds) || 1000),
      coinsPerDollar: 1000,
    };

    const res = await saveCloudPlatformSettings(validated, cryptoSettings.SOL);
    if (res.success) {
      setSettings(validated);
      setSaveSuccess(true);
      sound.playCoins();
      syncFromCloud();
      setTimeout(() => setSaveSuccess(false), 3000);
    }
  };

  const handleResetSettings = async () => {
    if (
      confirm(
        'Reset platform economy back to default rules ($15 min pack, $25 min SOL deposit, 92% profit margin)?'
      )
    ) {
      await saveCloudPlatformSettings(DEFAULT_ADMIN_SETTINGS, cryptoSettings.SOL);
      setSettings(DEFAULT_ADMIN_SETTINGS);
      sound.playCardFlip();
      syncFromCloud();
    }
  };

  // Handle cloud coin grant / deduct
  const handleExecuteCoinAdjustment = async () => {
    if (!selectedUserForCoins || isAdjustingCoins) return;
    const amount = parseInt(coinAdjustmentAmount, 10);
    if (isNaN(amount) || amount <= 0) {
      setAdjustMessage({ text: 'Please enter a valid coin amount.', error: true });
      return;
    }

    setIsAdjustingCoins(true);
    try {
      const delta = adjustActionType === 'grant' ? amount : -amount;
      const res = await adminAdjustUserBalance(
        selectedUserForCoins.profile.id,
        delta,
        coinAdjustmentReason || 'Admin adjustment',
        currentUser?.username || 'PlatformAdmin'
      );

      if (res.success) {
        sound.playCoins();
        setAdjustMessage({
          text: `Success: Updated cloud balance to ${res.newCoins.toLocaleString()} coins.`,
          error: false,
        });
        await syncFromCloud();
        setTimeout(() => {
          setSelectedUserForCoins(null);
          setAdjustMessage(null);
        }, 1300);
      } else {
        setAdjustMessage({ text: res.error || 'Adjustment failed', error: true });
      }
    } finally {
      setIsAdjustingCoins(false);
    }
  };

  // Export audit ledger as JSON
  const handleExportLedger = () => {
    const dataStr =
      'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(ledger, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute(
      'download',
      `pokemint-audit-ledger-${new Date().toISOString().slice(0, 10)}.json`
    );
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Compute Platform Totals
  const totalGrossDepositsUsd = ledger
    .filter((l) => l.type === 'deposit' && l.status === 'completed')
    .reduce((sum, l) => sum + (l.amountUsd || 0), 0);

  const totalUserDepositedUsd = users.reduce(
    (sum, u) => sum + (u.wallet?.totalDepositedUsd || 0),
    0
  );
  const effectiveGrossDepositsUsd = Math.max(totalGrossDepositsUsd, totalUserDepositedUsd);

  const totalCoinsMinted = ledger
    .filter(
      (l) => (l.type === 'deposit' || l.type === 'admin_grant') && l.status === 'completed'
    )
    .reduce((sum, l) => sum + Math.max(0, l.amountCoins || 0), 0);

  const totalPacksRippedCount = Math.max(
    ledger.filter((l) => l.type === 'pack_rip').length,
    users.reduce((sum, u) => sum + (u.wallet?.packsOpened || 0), 0)
  );

  const filteredUsers = users.filter((u) => {
    const q = userSearch.toLowerCase();
    return (
      u.profile.username.toLowerCase().includes(q) ||
      u.profile.email.toLowerCase().includes(q) ||
      u.profile.id.toLowerCase().includes(q)
    );
  });

  const filteredLedger = ledger.filter((item) => {
    if (ledgerFilter !== 'all' && item.type !== ledgerFilter) return false;
    if (!ledgerSearch) return true;
    const q = ledgerSearch.toLowerCase();
    return (
      item.username.toLowerCase().includes(q) ||
      item.details.toLowerCase().includes(q) ||
      (item.paymentReference && item.paymentReference.toLowerCase().includes(q)) ||
      item.id.toLowerCase().includes(q)
    );
  });

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Cloud Database Connection Status Banner */}
        {storageStatus && !storageStatus.persistent && (
          <div className="p-4 rounded-2xl bg-amber-950/60 border border-amber-500/50 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-start gap-3">
              <Database className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
              <div>
                <div className="text-sm font-bold text-amber-200">
                  Action Required on Vercel: Connect Persistent Cloud Database (2 Clicks)
                </div>
                <p className="text-xs text-amber-100/80 mt-0.5">
                  Currently running on temporary serverless disk (<code className="font-mono">/tmp</code>). To permanently persist all users &amp; SOL deposits across cold starts, open your{' '}
                  <strong>Vercel Project Dashboard → Storage → Create Database → Upstash Redis (or Neon Postgres)</strong> and connect it to this project.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Top Control Banner */}
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-6 backdrop-blur-md shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-40 bg-amber-500/10 blur-3xl pointer-events-none rounded-full" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
                <ShieldAlert className="w-6 h-6 text-slate-950 font-bold" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="text-2xl font-black tracking-tight text-white font-display">
                    PokéMint <span className="text-amber-400">Admin Control Suite</span>
                  </h1>
                  <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-[#14F195]/20 text-[#14F195] border border-[#14F195]/30">
                    SOL-Only Verified Live Mode
                  </span>
                  {storageStatus?.persistent && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      DB: {storageStatus.provider}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setActiveTab('emails')}
                    className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold uppercase border cursor-pointer ${
                      emailProviderConfigured
                        ? 'bg-[#CCFF00]/15 text-[#CCFF00] border-[#CCFF00]/35'
                        : 'bg-amber-500/20 text-amber-300 border-amber-400/40'
                    }`}
                  >
                    {emailProviderConfigured ? 'EMAIL FLOW: ACTIVE (2X/WK)' : 'EMAIL: SETUP'}
                  </button>
                </div>
                <p className="text-sm text-slate-400">
                  Global cloud user registry, wallet inspector, and verified Solana Mainnet deposit ledger.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={syncFromCloud}
                disabled={isSyncingCloud}
                className="px-3.5 py-2 text-xs font-bold text-[#14F195] bg-[#14F195]/10 hover:bg-[#14F195]/20 rounded-xl transition-all border border-[#14F195]/30 flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingCloud ? 'animate-spin' : ''}`} />
                <span>Sync Cloud DB</span>
              </button>

              <button
                onClick={() => {
                  revokeAdminSession();
                  onExitAdmin();
                }}
                className="px-4 py-2 text-sm font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-all border border-slate-700/60 shadow-sm"
              >
                Exit to Main Site
              </button>
            </div>
          </div>

          {/* Navigation Sub-Tabs */}
          <div className="flex items-center gap-2 mt-6 border-t border-slate-800 pt-4 overflow-x-auto">
            <button
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === 'overview'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <TrendingUp className="w-4 h-4" />
              <span>Executive Overview</span>
            </button>

            <button
              onClick={() => setActiveTab('economy')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === 'economy'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Settings className="w-4 h-4" />
              <span>Economy &amp; Odds Engine</span>
            </button>

            <button
              onClick={() => setActiveTab('users')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === 'users'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Registered Users</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs font-mono bg-slate-800 text-amber-300">
                {users.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('ledger')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === 'ledger'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <ReceiptText className="w-4 h-4" />
              <span>Live Audit Ledger</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs font-mono bg-slate-800 text-emerald-300">
                {ledger.length}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('gateways')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === 'gateways'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Coins className="w-4 h-4" />
              <span>SOL Treasury &amp; Deposits</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs font-mono bg-[#14F195]/20 text-[#14F195] border border-[#14F195]/30">
                SOL Only
              </span>
            </button>

            <button
              onClick={() => setActiveTab('emails')}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${
                activeTab === 'emails'
                  ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Mail className="w-4 h-4" />
              <span>Email Flows &amp; Campaigns</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs font-mono bg-[#CCFF00]/20 text-[#CCFF00] border border-[#CCFF00]/30">
                2x/Wk
              </span>
            </button>
          </div>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs uppercase font-bold tracking-wider">
                    Verified SOL Deposits (USD)
                  </span>
                  <DollarSign className="w-5 h-5 text-[#14F195]" />
                </div>
                <div className="text-3xl font-black text-white font-mono">
                  $
                  {effectiveGrossDepositsUsd.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </div>
                <div className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#14F195]" />
                  <span>100% On-Chain Solana Mainnet Verified</span>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs uppercase font-bold tracking-wider">
                    Registered Trainers
                  </span>
                  <Users className="w-5 h-5 text-amber-400" />
                </div>
                <div className="text-3xl font-black text-amber-400 font-mono">
                  {users.length.toLocaleString()}
                </div>
                <div className="mt-2 text-xs text-slate-400">
                  Minted Coins: {totalCoinsMinted.toLocaleString()}
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs uppercase font-bold tracking-wider">Packs Ripped</span>
                  <Package className="w-5 h-5 text-indigo-400" />
                </div>
                <div className="text-3xl font-black text-white font-mono">
                  {totalPacksRippedCount.toLocaleString()}
                </div>
                <div className="mt-2 text-xs text-slate-400">
                  Min $15.00 pack (15,000 coins)
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs uppercase font-bold tracking-wider">
                    House Margin Target
                  </span>
                  <Flame className="w-5 h-5 text-rose-400" />
                </div>
                <div className="text-3xl font-black text-emerald-400 font-mono">
                  {settings.houseProfitMarginPercent}% GGR
                </div>
                <div className="mt-2 text-xs text-slate-400">
                  Live SOL Spot: ${liveSolPrice.toFixed(2)} / SOL
                </div>
              </div>
            </div>

            {/* Quick Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Coins className="w-5 h-5 text-[#14F195]" />
                    <span>Exclusive Solana (SOL) Treasury Gateway</span>
                  </h3>
                  <button
                    onClick={() => setActiveTab('gateways')}
                    className="text-xs font-bold text-[#14F195] hover:underline flex items-center gap-1"
                  >
                    <span>Manage SOL Wallet</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-[#14F195]/20 text-[#14F195] flex items-center justify-center font-bold text-xs font-mono">
                        SOL
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">
                          Solana Mainnet-Beta Direct Settlement
                        </div>
                        <div className="text-xs text-slate-400 font-mono truncate max-w-xs">
                          {cryptoSettings.SOL}
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 text-xs rounded-full font-mono font-semibold bg-[#14F195]/20 text-[#14F195] border border-[#14F195]/30">
                      RPC VERIFIED
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-400" />
                  Security &amp; Anti-Exploit Guardrails
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#14F195] mt-0.5 shrink-0" />
                    <span>
                      <strong>Real On-Chain RPC Verification:</strong> Coins only credit after
                      Solana Mainnet confirms real SOL landed in your treasury address.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#14F195] mt-0.5 shrink-0" />
                    <span>
                      <strong>Atomic Anti-Double-Spend:</strong> Every Solana transaction signature
                      is permanently locked after verification.
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-[#14F195] mt-0.5 shrink-0" />
                    <span>
                      <strong>SOL-Only Treasury:</strong> Non-Solana chains disabled to prevent
                      wrong-network transfers.
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: ECONOMY & ODDS ENGINE */}
        {activeTab === 'economy' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Settings className="w-5 h-5 text-amber-400" />
                  Platform Economy &amp; Pull Rate Rules
                </h2>
                <p className="text-sm text-slate-400">
                  Saved directly to the central cloud configuration for all connected players.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetSettings}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-all flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Defaults
                </button>
                <button
                  onClick={handleSaveSettings}
                  className="px-5 py-2 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-all shadow-lg shadow-amber-500/20 flex items-center gap-1.5"
                >
                  <Save className="w-4 h-4" />
                  Save Changes
                </button>
              </div>
            </div>

            {saveSuccess && (
              <div className="p-3 bg-emerald-950/80 border border-emerald-500/50 rounded-xl text-emerald-300 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                Settings saved to central cloud configuration!
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-2">
                <label className="text-sm font-semibold text-slate-200 flex items-center justify-between">
                  <span>Minimum Pack Cost (PokéCoins)</span>
                  <span className="text-xs font-mono text-amber-400 font-bold">
                    ${(settings.minPackCostCoins / 1000).toFixed(2)} USD
                  </span>
                </label>
                <input
                  type="number"
                  min="15000"
                  step="1000"
                  value={settings.minPackCostCoins}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      minPackCostCoins: Math.max(15000, parseInt(e.target.value, 10) || 15000),
                    })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-white font-mono focus:outline-none focus:border-amber-400 text-sm"
                />
              </div>

              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-2">
                <label className="text-sm font-semibold text-slate-200 flex items-center justify-between">
                  <span>Minimum SOL Deposit Floor ($ USD)</span>
                  <span className="text-xs font-mono text-[#14F195] font-bold">
                    ~{(settings.minDepositUsd / liveSolPrice).toFixed(4)} SOL
                  </span>
                </label>
                <input
                  type="number"
                  min="25"
                  step="5"
                  value={settings.minDepositUsd}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      minDepositUsd: Math.max(25, parseFloat(e.target.value) || 25),
                    })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-white font-mono focus:outline-none focus:border-amber-400 text-sm"
                />
              </div>

              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-2">
                <label className="text-sm font-semibold text-slate-200 flex items-center justify-between">
                  <span>Target House Profit Retention</span>
                  <span className="text-xs font-mono text-emerald-400 font-bold">
                    {settings.houseProfitMarginPercent}% Margin
                  </span>
                </label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="80"
                    max="98"
                    value={settings.houseProfitMarginPercent}
                    onChange={(e) =>
                      setSettings({
                        ...settings,
                        houseProfitMarginPercent: parseInt(e.target.value, 10),
                      })
                    }
                    className="w-full accent-amber-400"
                  />
                  <span className="text-sm font-mono font-bold text-white w-12 text-right">
                    {settings.houseProfitMarginPercent}%
                  </span>
                </div>
              </div>

              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-2">
                <label className="text-sm font-semibold text-slate-200 flex items-center justify-between">
                  <span>Maximum Pullable Card Value ($ USD)</span>
                  <span className="text-xs font-mono text-rose-400 font-bold">
                    Capped at ${settings.maxPullValueUsd.toFixed(2)}
                  </span>
                </label>
                <input
                  type="number"
                  min="5"
                  max="5275000"
                  step="1000"
                  value={settings.maxPullValueUsd}
                  onChange={(e) =>
                    setSettings({
                      ...settings,
                      maxPullValueUsd: parseFloat(e.target.value) || 5275000.0,
                    })
                  }
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-white font-mono focus:outline-none focus:border-amber-400 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: USER & WALLET INSPECTOR */}
        {activeTab === 'users' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <Users className="w-5 h-5 text-amber-400" />
                  Registered Trainers &amp; Cloud Wallet Balances ({users.length})
                </h2>
                <p className="text-sm text-slate-400">
                  Global registry of all users across devices, verified SOL deposits, and coin
                  balances.
                </p>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search user, email or ID..."
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  className="pl-9 pr-4 py-2 bg-slate-950 border border-slate-700 rounded-xl text-sm text-white placeholder-slate-500 focus:outline-none focus:border-amber-400 w-64"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="bg-slate-950/80 text-xs font-mono uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Joined</th>
                    <th className="py-3 px-4">SOL Deposited</th>
                    <th className="py-3 px-4">Coin Balance</th>
                    <th className="py-3 px-4">TCG Portfolio</th>
                    <th className="py-3 px-4">Packs / Vault</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {filteredUsers.map((u) => (
                    <tr key={u.profile.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white flex items-center gap-1.5">
                          <span>{u.profile.username}</span>
                          {u.profile.role === 'admin' && (
                            <span className="px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                              ADMIN
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-400 font-mono">
                          {u.profile.email} • {u.profile.id}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono text-slate-400 whitespace-nowrap">
                        {new Date(u.profile.createdAt).toLocaleDateString()}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-[#14F195]">
                        ${(u.wallet.totalDepositedUsd || 0).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400">
                        {(u.wallet.coins || 0).toLocaleString()}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                        ${u.totalTcgFundsUsd.toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-300">
                        {u.wallet.packsOpened || 0} packs · {u.vaultCardCount} cards
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedUserForRecovery(u);
                              setRecoveryMode('code');
                              setRecoveryPasswordInput('');
                              setRecoveryEmailInput(u.profile.email);
                              setGeneratedResetInfo(null);
                              setRecoveryFeedback(null);
                            }}
                            className="px-2.5 py-1.5 text-xs font-bold text-cyan-300 hover:text-slate-950 bg-cyan-500/15 hover:bg-cyan-400 border border-cyan-500/40 rounded-lg transition-all cursor-pointer inline-flex items-center gap-1"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                            <span>Reset / Email</span>
                          </button>

                          <button
                            onClick={() => {
                              setSelectedUserForCoins(u);
                              setAdjustActionType('grant');
                              setCoinAdjustmentAmount('25000');
                              setCoinAdjustmentReason('Promotional coin grant');
                              setAdjustMessage(null);
                            }}
                            className="px-3 py-1.5 text-xs font-bold text-amber-300 hover:text-slate-950 bg-amber-500/15 hover:bg-amber-400 border border-amber-500/40 rounded-lg transition-all cursor-pointer"
                          >
                            Adjust Coins
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredUsers.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500 text-sm">
                        No registered trainers found matching your search.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Adjust Coin Modal */}
            {selectedUserForCoins && (
              <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-slate-900 border border-amber-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <h3 className="font-bold text-white text-base">
                      Adjust Cloud Wallet: {selectedUserForCoins.profile.username}
                    </h3>
                    <button
                      onClick={() => setSelectedUserForCoins(null)}
                      className="text-slate-400 hover:text-white"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="text-xs text-slate-400">
                    Current Balance:{' '}
                    <span className="font-mono font-bold text-amber-400">
                      {(selectedUserForCoins.wallet.coins || 0).toLocaleString()} coins
                    </span>
                  </div>

                  <div className="flex rounded-lg bg-slate-950 p-1 border border-slate-800">
                    <button
                      onClick={() => setAdjustActionType('grant')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
                        adjustActionType === 'grant'
                          ? 'bg-emerald-500 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      + Grant Coins
                    </button>
                    <button
                      onClick={() => setAdjustActionType('deduct')}
                      className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
                        adjustActionType === 'deduct'
                          ? 'bg-rose-500 text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      - Deduct Coins
                    </button>
                  </div>

                  <div>
                    <label className="text-xs text-slate-300 font-semibold mb-1 block">
                      Coin Amount
                    </label>
                    <input
                      type="number"
                      step="1000"
                      value={coinAdjustmentAmount}
                      onChange={(e) => setCoinAdjustmentAmount(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-sm focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-300 font-semibold mb-1 block">
                      Audit Reason
                    </label>
                    <input
                      type="text"
                      value={coinAdjustmentReason}
                      onChange={(e) => setCoinAdjustmentReason(e.target.value)}
                      placeholder="e.g. Compensation, VIP grant..."
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  {adjustMessage && (
                    <div
                      className={`p-2.5 rounded-lg text-xs font-medium ${
                        adjustMessage.error
                          ? 'bg-rose-950/80 text-rose-300 border border-rose-500/40'
                          : 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {adjustMessage.text}
                    </div>
                  )}

                  <div className="flex gap-2 pt-2">
                    <button
                      onClick={() => setSelectedUserForCoins(null)}
                      className="flex-1 py-2 text-sm text-slate-400 hover:text-white bg-slate-800 rounded-xl"
                    >
                      Cancel
                    </button>
                    <button
                      disabled={isAdjustingCoins}
                      onClick={handleExecuteCoinAdjustment}
                      className="flex-1 py-2 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 rounded-xl shadow-lg"
                    >
                      {isAdjustingCoins ? 'Updating...' : 'Confirm Adjustment'}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Admin Account Recovery (Password / Email Reset) Modal */}
            {selectedUserForRecovery && (
              <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="bg-slate-900 border border-cyan-500/40 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                    <div>
                      <h3 className="font-bold text-white text-base flex items-center gap-2">
                        <KeyRound className="w-4 h-4 text-cyan-400" />
                        <span>Account Recovery: {selectedUserForRecovery.profile.username}</span>
                      </h3>
                      <p className="text-xs font-mono text-slate-400 mt-0.5">
                        {selectedUserForRecovery.profile.email}
                      </p>
                    </div>
                    <button
                      onClick={() => setSelectedUserForRecovery(null)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Mode Switcher */}
                  <div className="grid grid-cols-3 rounded-lg bg-slate-950 p-1 border border-slate-800 text-xs font-bold">
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryMode('code');
                        setRecoveryFeedback(null);
                      }}
                      className={`py-1.5 rounded-md cursor-pointer ${
                        recoveryMode === 'code'
                          ? 'bg-cyan-400 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Reset Code
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryMode('password');
                        setRecoveryFeedback(null);
                      }}
                      className={`py-1.5 rounded-md cursor-pointer ${
                        recoveryMode === 'password'
                          ? 'bg-cyan-400 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Set Password
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRecoveryMode('email');
                        setRecoveryFeedback(null);
                      }}
                      className={`py-1.5 rounded-md cursor-pointer ${
                        recoveryMode === 'email'
                          ? 'bg-cyan-400 text-slate-950'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Change Email
                    </button>
                  </div>

                  {recoveryMode === 'code' && (
                    <div className="space-y-3">
                      <p className="text-xs text-slate-300 leading-relaxed">
                        Generate a secure 15-minute 6-digit recovery code and 1-click reset link.
                        If an email provider key is configured, it is also emailed directly to the
                        user.
                      </p>

                      <button
                        type="button"
                        disabled={recoveryBusy}
                        onClick={async () => {
                          setRecoveryBusy(true);
                          setRecoveryFeedback(null);
                          try {
                            const res = await adminGenerateResetCode(
                              selectedUserForRecovery.profile.id
                            );
                            if (res.success && res.code && res.resetLink) {
                              sound.playCoins();
                              setGeneratedResetInfo({
                                code: res.code,
                                resetLink: res.resetLink,
                                emailSent: res.emailSent,
                              });
                              setRecoveryFeedback({
                                text: res.emailSent
                                  ? 'Reset email dispatched & recovery code generated!'
                                  : '15-minute recovery code generated! Share the code or 1-click link below with the user.',
                                error: false,
                              });
                              syncFromCloud();
                            } else {
                              setRecoveryFeedback({
                                text: res.error || 'Failed to generate reset code.',
                                error: true,
                              });
                            }
                          } finally {
                            setRecoveryBusy(false);
                          }
                        }}
                        className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
                      >
                        {recoveryBusy ? 'Generating...' : 'Generate Reset Code & Link'}
                      </button>

                      {generatedResetInfo && (
                        <div className="p-3.5 rounded-xl bg-slate-950 border border-cyan-500/40 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] text-slate-400 uppercase font-bold">
                              6-Digit Code:
                            </span>
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-lg font-black text-[#CCFF00] tracking-widest">
                                {generatedResetInfo.code}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  navigator.clipboard.writeText(generatedResetInfo.code)
                                }
                                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 cursor-pointer"
                                title="Copy Code"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[11px] text-slate-400 uppercase font-bold block">
                              1-Click Reset URL:
                            </span>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                readOnly
                                value={generatedResetInfo.resetLink}
                                className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2 py-1.5 text-[11px] font-mono text-cyan-300"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  navigator.clipboard.writeText(generatedResetInfo.resetLink)
                                }
                                className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white cursor-pointer"
                              >
                                Copy
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {recoveryMode === 'password' && (
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-300 block mb-1">
                          New Password (min 6 characters)
                        </label>
                        <input
                          type="password"
                          value={recoveryPasswordInput}
                          onChange={(e) => setRecoveryPasswordInput(e.target.value)}
                          placeholder="Enter new password..."
                          className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white text-sm focus:border-cyan-400 focus:outline-none"
                        />
                      </div>

                      <button
                        type="button"
                        disabled={recoveryBusy}
                        onClick={async () => {
                          setRecoveryBusy(true);
                          setRecoveryFeedback(null);
                          try {
                            const res = await adminSetUserPassword(
                              selectedUserForRecovery.profile.id,
                              recoveryPasswordInput
                            );
                            if (res.success) {
                              sound.playCoins();
                              setRecoveryPasswordInput('');
                              setRecoveryFeedback({
                                text: res.message || 'Password updated in Cloud DB!',
                                error: false,
                              });
                              syncFromCloud();
                            } else {
                              setRecoveryFeedback({
                                text: res.error || 'Failed to set password.',
                                error: true,
                              });
                            }
                          } finally {
                            setRecoveryBusy(false);
                          }
                        }}
                        className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
                      >
                        {recoveryBusy ? 'Saving...' : 'Set New Password Now'}
                      </button>
                    </div>
                  )}

                  {recoveryMode === 'email' && (
                    <div className="space-y-3">
                      <div>
                        <label className="text-xs font-semibold text-slate-300 block mb-1">
                          New Account Email Address
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                          <input
                            type="email"
                            value={recoveryEmailInput}
                            onChange={(e) => setRecoveryEmailInput(e.target.value)}
                            placeholder="new-email@example.com"
                            className="w-full bg-slate-950 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-white text-sm focus:border-cyan-400 focus:outline-none"
                          />
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={recoveryBusy}
                        onClick={async () => {
                          setRecoveryBusy(true);
                          setRecoveryFeedback(null);
                          try {
                            const res = await adminUpdateUserEmail(
                              selectedUserForRecovery.profile.id,
                              recoveryEmailInput
                            );
                            if (res.success) {
                              sound.playCoins();
                              setRecoveryFeedback({
                                text: res.message || 'Email updated in Cloud DB!',
                                error: false,
                              });
                              syncFromCloud();
                            } else {
                              setRecoveryFeedback({
                                text: res.error || 'Failed to update email.',
                                error: true,
                              });
                            }
                          } finally {
                            setRecoveryBusy(false);
                          }
                        }}
                        className="w-full py-2.5 rounded-xl bg-cyan-400 hover:bg-cyan-300 disabled:opacity-50 text-slate-950 font-black text-xs uppercase tracking-wider cursor-pointer"
                      >
                        {recoveryBusy ? 'Updating...' : 'Save New Email Address'}
                      </button>
                    </div>
                  )}

                  {recoveryFeedback && (
                    <div
                      className={`p-2.5 rounded-lg text-xs font-medium ${
                        recoveryFeedback.error
                          ? 'bg-rose-950/80 text-rose-300 border border-rose-500/40'
                          : 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
                      }`}
                    >
                      {recoveryFeedback.text}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 4: AUDIT LEDGER */}
        {activeTab === 'ledger' && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <ReceiptText className="w-5 h-5 text-amber-400" />
                  Global Cloud Financial &amp; Activity Ledger
                </h2>
                <p className="text-sm text-slate-400">
                  Chronological record of verified SOL deposits, user signups, pack openings, and
                  card sellbacks across all devices.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportLedger}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-all flex items-center gap-1.5"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export JSON
                </button>
                <button
                  onClick={async () => {
                    if (confirm('Clear cloud audit log history?')) {
                      await clearCloudAuditLedger();
                      syncFromCloud();
                    }
                  }}
                  className="px-3 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 bg-rose-950/40 hover:bg-rose-900/40 rounded-xl transition-all"
                >
                  Clear Logs
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
                {(
                  ['all', 'deposit', 'signup', 'pack_rip', 'sellback', 'admin_grant'] as const
                ).map((filter) => (
                  <button
                    key={filter}
                    onClick={() => setLedgerFilter(filter)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold uppercase tracking-wider transition-all whitespace-nowrap ${
                      ledgerFilter === filter
                        ? 'bg-amber-400 text-slate-950 font-bold'
                        : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {filter.replace('_', ' ')}
                  </button>
                ))}
              </div>

              <div className="relative w-full sm:w-72 sm:ml-auto">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter Solscan tx, user, notes..."
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 font-mono uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Type</th>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Solscan / Ref</th>
                    <th className="py-3 px-4">USD</th>
                    <th className="py-3 px-4">PokéCoins</th>
                    <th className="py-3 px-4">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {filteredLedger.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                        {new Date(row.timestamp).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        <span className="block text-[10px] text-slate-500">
                          {new Date(row.timestamp).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded font-mono font-bold uppercase text-[10px] ${
                            row.type === 'deposit'
                              ? 'bg-[#14F195]/20 text-[#14F195] border border-[#14F195]/30'
                              : row.type === 'signup'
                              ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                              : row.type === 'pack_rip'
                              ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                              : row.type === 'sellback'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                              : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                          }`}
                        >
                          {row.type}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-white whitespace-nowrap">
                        {row.username}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-400 whitespace-nowrap">
                        {row.paymentReference ? (
                          <a
                            href={`https://solscan.io/tx/${row.paymentReference}`}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[#14F195] hover:underline flex items-center gap-1"
                          >
                            <span>{row.paymentReference.slice(0, 10)}...</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        ) : (
                          row.gateway || 'internal'
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-[#14F195] whitespace-nowrap">
                        {row.amountUsd ? `$${row.amountUsd.toFixed(2)}` : '—'}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-amber-400 whitespace-nowrap">
                        {row.amountCoins
                          ? `${row.amountCoins > 0 ? '+' : ''}${row.amountCoins.toLocaleString()}`
                          : '0'}
                      </td>
                      <td className="py-3 px-4 text-slate-300 max-w-sm truncate" title={row.details}>
                        {row.details}
                      </td>
                    </tr>
                  ))}
                  {filteredLedger.length === 0 && (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-slate-500">
                        No transactions found matching your criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: SOLANA TREASURY & ON-CHAIN DEPOSITS */}
        {activeTab === 'gateways' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-slate-900 via-emerald-950/30 to-slate-900 border border-[#14F195]/30 rounded-2xl p-6 shadow-xl">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-[#14F195]/20 text-[#14F195] border border-[#14F195]/30 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-[#14F195] animate-pulse" />
                      Solana Mainnet-Beta Exclusive
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 font-semibold">
                      Live Spot: ${liveSolPrice.toFixed(2)} / SOL
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-white font-display">
                    Official Solana (SOL) Treasury Hub
                  </h2>
                  <p className="text-sm text-slate-300 max-w-2xl mt-1">
                    All store deposits exclusively accept native <strong>SOL</strong> on Solana
                    Mainnet-Beta and verify exact lamport settlement via live RPC before crediting
                    PokéCoins.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={testingGateway}
                    onClick={handleRunCryptoHandshake}
                    className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-[#14F195] bg-[#14F195]/10 hover:bg-[#14F195]/20 border border-[#14F195]/30 transition-all disabled:opacity-50"
                  >
                    {testingGateway ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>Test Solana RPC</span>
                  </button>

                  <button
                    onClick={() => handleSaveCryptoGateway()}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm bg-[#14F195] hover:bg-emerald-400 text-slate-950 shadow-lg transition-all"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save SOL Treasury Wallet</span>
                  </button>
                </div>
              </div>

              {gatewayFeedback && (
                <div
                  className={`mt-4 p-3 rounded-xl text-sm font-semibold flex items-center gap-2 ${
                    gatewayFeedback.error
                      ? 'bg-rose-500/20 border border-rose-500/30 text-rose-300'
                      : 'bg-emerald-500/20 border border-emerald-500/30 text-emerald-300'
                  }`}
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{gatewayFeedback.text}</span>
                </div>
              )}

              {testResult && (
                <div
                  className={`mt-4 p-4 rounded-xl border flex items-start gap-3 ${
                    testResult.success
                      ? 'bg-emerald-950/50 border-[#14F195]/40 text-emerald-200'
                      : 'bg-rose-950/50 border-rose-500/40 text-rose-200'
                  }`}
                >
                  {testResult.success ? (
                    <CheckCircle2 className="w-5 h-5 text-[#14F195] shrink-0 mt-0.5" />
                  ) : (
                    <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div className="text-xs">{testResult.message}</div>
                </div>
              )}

              {/* Single Hardcoded SOL Treasury Address Display */}
              <div className="mt-5 p-4 rounded-xl bg-slate-950/80 border border-[#14F195]/30 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-xs text-white flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#14F195]" />
                    Official SOL Receiving Wallet Address (Hardcoded &amp; Locked)
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-400/40">
                      IMMUTABLE
                    </span>
                  </span>
                  <a
                    href={`https://solscan.io/account/${cryptoSettings.SOL}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs font-mono text-[#14F195] hover:underline flex items-center gap-1"
                  >
                    <span>View Treasury on Solscan</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>
                <input
                  type="text"
                  readOnly
                  value={cryptoSettings.SOL}
                  className="w-full bg-slate-900 border border-[#14F195]/40 rounded-lg px-3 py-2.5 text-xs font-mono text-[#14F195] font-bold select-all focus:outline-none cursor-default"
                />
              </div>
            </div>

            {/* VERIFIED ON-CHAIN SOL DEPOSITS TABLE */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-white text-base flex items-center gap-2">
                    Verified On-Chain SOL Deposit Receipts
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#14F195]/20 text-[#14F195] font-bold border border-[#14F195]/30">
                      {ledger.filter((l) => l.type === 'deposit').length} DEPOSITS
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Every entry below was cryptographically verified on Solana Mainnet-Beta RPC.
                  </p>
                </div>
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-950/80 text-slate-400 font-mono uppercase border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4">Solana Tx Signature</th>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Trainer</th>
                      <th className="py-2.5 px-4">USD Value</th>
                      <th className="py-2.5 px-4">PokéCoins Credited</th>
                      <th className="py-2.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {ledger
                      .filter((l) => l.type === 'deposit')
                      .map((dep) => (
                        <tr key={dep.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-[#14F195]">
                            {dep.paymentReference ? (
                              <a
                                href={`https://solscan.io/tx/${dep.paymentReference}`}
                                target="_blank"
                                rel="noreferrer"
                                className="hover:underline flex items-center gap-1"
                              >
                                <span>
                                  {dep.paymentReference.slice(0, 12)}...
                                  {dep.paymentReference.slice(-6)}
                                </span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              dep.id.slice(0, 14)
                            )}
                          </td>
                          <td className="py-3 px-4 text-slate-400 font-mono whitespace-nowrap">
                            {new Date(dep.timestamp).toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-white">{dep.username}</div>
                            <div className="text-[11px] text-slate-500 font-mono">{dep.details}</div>
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-[#14F195]">
                            ${(dep.amountUsd || 0).toFixed(2)} USD
                          </td>
                          <td className="py-3 px-4 font-mono text-amber-300 font-bold">
                            +{dep.amountCoins.toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-[#14F195]/20 text-[#14F195] border border-[#14F195]/30">
                              {dep.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    {ledger.filter((l) => l.type === 'deposit').length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">
                          No SOL deposits recorded yet. Verified Solana Mainnet deposits ($25+
                          floor) appear here automatically.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'emails' && <AdminEmailCampaignsPanel />}
      </div>
    </div>
  );
};
