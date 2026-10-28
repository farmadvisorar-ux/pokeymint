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
  PlusCircle,
  MinusCircle,
  Search,
  CheckCircle2,
  AlertTriangle,
  Lock,
  Download,
  Filter,
  Eye,
  EyeOff,
  Flame,
  Key,
  ExternalLink,
  Check,
  RefreshCw,
  QrCode,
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
  saveAdminSettings,
  DEFAULT_ADMIN_SETTINGS,
  getAuditLedger,
  clearAuditLedger,
  getAllUsersAdminSummary,
  adminAdjustUserBalance,
  UserAdminSummary,
  revokeAdminSession,
  getPaymentGatewaySettings,
  savePaymentGatewaySettings,
  getCryptoGatewaySettings,
  saveCryptoGatewaySettings,
  testGatewayHandshake,
} from '../services/adminService';
import { sound } from '../utils/audio';

interface AdminDashboardViewProps {
  onExitAdmin: () => void;
  currentUser: UserProfile | null;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  onExitAdmin,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'economy' | 'users' | 'ledger' | 'gateways'>('overview');
  const [settings, setSettings] = useState<AdminEconomySettings>(() => getAdminSettings());
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [users, setUsers] = useState<UserAdminSummary[]>([]);
  const [ledger, setLedger] = useState<AuditLedgerEntry[]>([]);
  const [userSearch, setUserSearch] = useState<string>('');
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'deposit' | 'pack_rip' | 'sellback' | 'admin_grant'>('all');
  const [ledgerSearch, setLedgerSearch] = useState<string>('');

  // Exclusive Multi-Chain Crypto Gateway Settings State (BTC, SOL, ETH, USDT, DOGE, XRP, SUI)
  const [gatewaySettings, setGatewaySettings] = useState<PaymentGatewaySettings>(() => getPaymentGatewaySettings());
  const [cryptoSettings, setCryptoSettings] = useState<CryptoGatewaySettings>(() => getCryptoGatewaySettings());
  const [gatewayFeedback, setGatewayFeedback] = useState<{ text: string; error?: boolean } | null>(null);
  const [testingGateway, setTestingGateway] = useState<'crypto' | null>(null);
  const [testResult, setTestResult] = useState<{ gateway: 'crypto'; success: boolean; message: string } | null>(null);

  // Selected user for coin adjustment modal
  const [selectedUserForCoins, setSelectedUserForCoins] = useState<UserAdminSummary | null>(null);
  const [coinAdjustmentAmount, setCoinAdjustmentAmount] = useState<string>('25000');
  const [coinAdjustmentReason, setCoinAdjustmentReason] = useState<string>('Promotional deposit credit');
  const [adjustActionType, setAdjustActionType] = useState<'grant' | 'deduct'>('grant');
  const [adjustMessage, setAdjustMessage] = useState<{ text: string; error?: boolean } | null>(null);

  // Refresh data
  const refreshData = () => {
    setSettings(getAdminSettings());
    setUsers(getAllUsersAdminSummary());
    setLedger(getAuditLedger());
    setGatewaySettings(getPaymentGatewaySettings());
    setCryptoSettings(getCryptoGatewaySettings());
  };

  useEffect(() => {
    refreshData();

    const handleLedgerUpdate = () => {
      setLedger(getAuditLedger());
      setUsers(getAllUsersAdminSummary());
    };

    const handleGatewayUpdate = () => {
      setGatewaySettings(getPaymentGatewaySettings());
      setCryptoSettings(getCryptoGatewaySettings());
    };

    window.addEventListener('pokemint_ledger_updated', handleLedgerUpdate);
    window.addEventListener('pokemint_wallet_sync', handleLedgerUpdate);
    window.addEventListener('pokemint_gateway_settings_changed', handleGatewayUpdate);
    window.addEventListener('pokemint_crypto_settings_changed', handleGatewayUpdate);
    return () => {
      window.removeEventListener('pokemint_ledger_updated', handleLedgerUpdate);
      window.removeEventListener('pokemint_wallet_sync', handleLedgerUpdate);
      window.removeEventListener('pokemint_gateway_settings_changed', handleGatewayUpdate);
      window.removeEventListener('pokemint_crypto_settings_changed', handleGatewayUpdate);
    };
  }, []);

  // Save Crypto Gateway Settings
  const handleSaveCryptoGateway = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    saveCryptoGatewaySettings(cryptoSettings);
    savePaymentGatewaySettings({
      ...gatewaySettings,
      crypto: cryptoSettings,
    });
    sound.playCoins();
    setGatewayFeedback({
      text: 'Multi-Chain Crypto Gateway addresses saved successfully across all 7 chains!',
      error: false,
    });
    setTimeout(() => setGatewayFeedback(null), 4000);
  };

  // Run Test Crypto Handshake
  const handleRunCryptoHandshake = async () => {
    setTestingGateway('crypto');
    setTestResult(null);
    try {
      const res = await testGatewayHandshake('crypto');
      setTestResult({
        gateway: 'crypto',
        success: res.success,
        message: res.message,
      });
      if (res.success) {
        sound.playCoins();
      } else {
        sound.playCardFlip();
      }
    } catch (err: any) {
      setTestResult({
        gateway: 'crypto',
        success: false,
        message: err?.message || 'Handshake test failed',
      });
    } finally {
      setTestingGateway(null);
    }
  };

  // Save economy settings
  const handleSaveSettings = () => {
    // Validations: pack >= 15000 coins ($15 min), deposit >= $25
    const validated: AdminEconomySettings = {
      ...settings,
      minPackCostCoins: Math.max(15000, Number(settings.minPackCostCoins) || 15000),
      minDepositUsd: Math.max(25.0, Number(settings.minDepositUsd) || 25.0),
      houseProfitMarginPercent: Math.min(99, Math.max(80, Number(settings.houseProfitMarginPercent) || 92)),
      maxPullValueUsd: Math.min(25000.0, Math.max(5.0, Number(settings.maxPullValueUsd) || 20000.0)),
      topHitCardOdds: Math.max(50, Number(settings.topHitCardOdds) || 1000),
      coinsPerDollar: 1000,
    };

    saveAdminSettings(validated);
    setSettings(validated);
    setSaveSuccess(true);
    sound.playCoins();
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  const handleResetSettings = () => {
    if (confirm('Reset platform economy back to default rules ($15 min pack, $25 min deposit, 95% profit margin)?')) {
      saveAdminSettings(DEFAULT_ADMIN_SETTINGS);
      setSettings(DEFAULT_ADMIN_SETTINGS);
      sound.playCardFlip();
    }
  };

  // Handle coin grant / deduct
  const handleExecuteCoinAdjustment = () => {
    if (!selectedUserForCoins) return;
    const amount = parseInt(coinAdjustmentAmount, 10);
    if (isNaN(amount) || amount <= 0) {
      setAdjustMessage({ text: 'Please enter a valid coin amount.', error: true });
      return;
    }

    const delta = adjustActionType === 'grant' ? amount : -amount;
    const res = adminAdjustUserBalance(
      selectedUserForCoins.profile.id,
      delta,
      coinAdjustmentReason || 'Admin adjustment',
      currentUser?.username || 'PlatformAdmin'
    );

    if (res.success) {
      sound.playCoins();
      setAdjustMessage({ text: `Success: Updated balance to ${res.newCoins.toLocaleString()} coins.`, error: false });
      refreshData();
      setTimeout(() => {
        setSelectedUserForCoins(null);
        setAdjustMessage(null);
      }, 1500);
    } else {
      setAdjustMessage({ text: res.error || 'Adjustment failed', error: true });
    }
  };

  // Export audit ledger as JSON
  const handleExportLedger = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(ledger, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `pokemint-audit-ledger-${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  // Compute Platform Totals for Overview KPIs
  const totalGrossDepositsUsd = ledger
    .filter((l) => l.type === 'deposit' && l.status === 'completed')
    .reduce((sum, l) => sum + (l.amountUsd || 0), 0);

  const totalCoinsMinted = ledger
    .filter((l) => (l.type === 'deposit' || l.type === 'admin_grant') && l.status === 'completed')
    .reduce((sum, l) => sum + (l.amountCoins || 0), 0);

  const totalPacksRippedCount = ledger
    .filter((l) => l.type === 'pack_rip')
    .length;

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
        {/* Top Control Banner */}
        <div className="bg-slate-900/90 border border-amber-500/30 rounded-2xl p-6 backdrop-blur-md shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-80 h-40 bg-amber-500/10 blur-3xl pointer-events-none rounded-full" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-rose-600 flex items-center justify-center shadow-lg shadow-amber-500/20">
                <ShieldAlert className="w-6 h-6 text-slate-950 font-bold" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-black tracking-tight text-white font-display">
                    PokéMint <span className="text-amber-400">Admin Control Suite</span>
                  </h1>
                  <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Live Mode Active
                  </span>
                </div>
                <p className="text-sm text-slate-400">
                  Authoritative economy governor, user wallet inspector, and financial transaction audit ledger.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3">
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
              <span>Platform Overview</span>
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
              <span>Economy & Odds Engine</span>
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
              <span>User & Wallet Inspector</span>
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
              <span>Crypto Gateway & Wallets</span>
              <span className="ml-1 px-1.5 py-0.5 rounded-full text-xs font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                7 Chains Active
              </span>
            </button>
          </div>
        </div>

        {/* TAB 1: OVERVIEW */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs uppercase font-bold tracking-wider">Gross Deposits (USD)</span>
                  <DollarSign className="w-5 h-5 text-emerald-400" />
                </div>
                <div className="text-3xl font-black text-white font-mono">
                  ${totalGrossDepositsUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </div>
                <div className="mt-2 text-xs text-slate-400 flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>100% Crypto Direct Settlement (7 Chains)</span>
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs uppercase font-bold tracking-wider">PokéCoins Minted</span>
                  <Coins className="w-5 h-5 text-amber-400" />
                </div>
                <div className="text-3xl font-black text-amber-400 font-mono">
                  {totalCoinsMinted.toLocaleString()}
                </div>
                <div className="mt-2 text-xs text-slate-400">
                  Fixed rate: 1,000 Coins / $1.00 USD
                </div>
              </div>

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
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

              <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-5 shadow-lg relative overflow-hidden">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs uppercase font-bold tracking-wider">House Margin Target</span>
                  <Flame className="w-5 h-5 text-rose-400" />
                </div>
                <div className="text-3xl font-black text-emerald-400 font-mono">
                  {settings.houseProfitMarginPercent}% GGR
                </div>
                <div className="mt-2 text-xs text-slate-400">
                  Top hit capped: 1 in {settings.topHitCardOdds} cards
                </div>
              </div>
            </div>

            {/* Quick Status Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    <Coins className="w-5 h-5 text-amber-400" />
                    <span>Multi-Chain Crypto Gateway (7 Chains)</span>
                  </h3>
                  <button
                    onClick={() => setActiveTab('gateways')}
                    className="text-xs font-bold text-amber-400 hover:text-amber-300 hover:underline flex items-center gap-1"
                  >
                    <span>Manage Wallets</span>
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs font-mono">
                        ₿
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">BTC · SOL · ETH Direct Ingestion</div>
                        <div className="text-xs text-slate-400 font-mono truncate max-w-xs">
                          BTC: {cryptoSettings.BTC.slice(0, 10)}... · SOL: {cryptoSettings.SOL.slice(0, 8)}...
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 text-xs rounded-full font-mono font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      ON-CHAIN ACTIVE
                    </span>
                  </div>

                  <div className="flex items-center justify-between p-3.5 bg-slate-950/60 rounded-xl border border-slate-800">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-teal-500/20 text-teal-400 flex items-center justify-center font-bold text-xs font-mono">
                        ₮
                      </div>
                      <div>
                        <div className="text-sm font-semibold text-white">USDT · DOGE · XRP · SUI Multi-Chain</div>
                        <div className="text-xs text-slate-400 font-mono">
                          XRP Destination Tag: {cryptoSettings.XRP_TAG || '108492'} · Instant Web3 Settlement
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 text-xs rounded-full font-mono font-semibold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                      7 NETWORKS LIVE
                    </span>
                  </div>
                </div>
              </div>


              <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-6">
                <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
                  <ShieldAlert className="w-5 h-5 text-amber-400" />
                  Live Rules & Guardrails
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                    <span><strong>Min Deposit $25.00:</strong> Enforced in all deposit flows (yielding min 25,000 coins).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                    <span><strong>Min Pack Price $15.00:</strong> 15,000 coins floor on pack ripping.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                    <span><strong>Dynamic Fun Odds with $350.00 Peak Grail:</strong> Top pull ceiling is $350.00 (Moonbreon / 1st Ed Charizard) with heavy ~92% house margin retention.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 mt-0.5 shrink-0" />
                    <span><strong>Authentic Account Enforcement:</strong> Demo mock accounts removed; real accounts start at 0 coins.</span>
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
                  Platform Economy & Pull Rate Rules
                </h2>
                <p className="text-sm text-slate-400">
                  Changes take effect immediately across all booster pack purchases and live pull calculations.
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
                Settings saved and broadcast to all live clients!
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Minimum Pack Price */}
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
                  onChange={(e) => setSettings({ ...settings, minPackCostCoins: Math.max(15000, parseInt(e.target.value, 10) || 15000) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-white font-mono focus:outline-none focus:border-amber-400 text-sm"
                />
                <p className="text-xs text-slate-400">
                  Enforces minimal pack price across the site (cannot be set lower than 15,000 coins / $15.00).
                </p>
              </div>

              {/* Minimum Cash Deposit */}
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-2">
                <label className="text-sm font-semibold text-slate-200 flex items-center justify-between">
                  <span>Minimum Cash Deposit ($ USD)</span>
                  <span className="text-xs font-mono text-amber-400 font-bold">
                    {(settings.minDepositUsd * 1000).toLocaleString()} Coins
                  </span>
                </label>
                <input
                  type="number"
                  min="25"
                  step="5"
                  value={settings.minDepositUsd}
                  onChange={(e) => setSettings({ ...settings, minDepositUsd: Math.max(25, parseFloat(e.target.value) || 25) })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-white font-mono focus:outline-none focus:border-amber-400 text-sm"
                />
                <p className="text-xs text-slate-400">
                  Strictly enforced minimum deposit for crypto payments ($25.00 floor).
                </p>
              </div>

              {/* House Retention / Profit Rate */}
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
                    onChange={(e) => setSettings({ ...settings, houseProfitMarginPercent: parseInt(e.target.value, 10) })}
                    className="w-full accent-amber-400"
                  />
                  <span className="text-sm font-mono font-bold text-white w-12 text-right">
                    {settings.houseProfitMarginPercent}%
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Calibrates the bulk sellback yield (~110-180 coins per bulk card) ensuring the platform retains 95% profit.
                </p>
              </div>

              {/* Top Card Cap */}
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
                  max="25000"
                  step="50"
                  value={settings.maxPullValueUsd}
                  onChange={(e) => setSettings({ ...settings, maxPullValueUsd: parseFloat(e.target.value) || 20000.0 })}
                  className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3.5 py-2 text-white font-mono focus:outline-none focus:border-amber-400 text-sm"
                />
                <p className="text-xs text-slate-400">
                  Cards above this valuation are automatically excluded from the pack rip generator pools.
                </p>
              </div>

              {/* Top Hit Odds Interval */}
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-xl p-4 space-y-2 md:col-span-2">
                <label className="text-sm font-semibold text-slate-200 flex items-center justify-between">
                  <span>Top-Hit Drop Rate (1 in N cards)</span>
                  <span className="text-xs font-mono text-amber-400 font-bold">
                    1 in {settings.topHitCardOdds} Cards ({(100 / settings.topHitCardOdds).toFixed(3)}%)
                  </span>
                </label>
                <div className="flex items-center gap-4">
                  <input
                    type="range"
                    min="100"
                    max="1000"
                    step="50"
                    value={settings.topHitCardOdds}
                    onChange={(e) => setSettings({ ...settings, topHitCardOdds: parseInt(e.target.value, 10) })}
                    className="w-full accent-amber-400"
                  />
                  <span className="text-sm font-mono font-bold text-white w-24 text-right">
                    1 in {settings.topHitCardOdds}
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Calibrated to your requested rule: 1 $15-tier hit card for every 500 cards pulled.
                </p>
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
                  Registered Trainers & Wallet Balances
                </h2>
                <p className="text-sm text-slate-400">
                  Inspect user accounts, total TCG portfolio funds, and issue coin balance grants.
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

            {/* Users Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-sm text-slate-300">
                <thead className="bg-slate-950/80 text-xs font-mono uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Role</th>
                    <th className="py-3 px-4">Coin Balance</th>
                    <th className="py-3 px-4">TCG Portfolio Funds</th>
                    <th className="py-3 px-4">Vault Cards</th>
                    <th className="py-3 px-4">Packs Ripped</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {filteredUsers.map((u) => (
                    <tr key={u.profile.id} className="hover:bg-slate-800/40 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-white">{u.profile.username}</div>
                        <div className="text-xs text-slate-400 font-mono">{u.profile.email} • {u.profile.id}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`px-2 py-0.5 rounded text-xs font-mono font-bold ${
                            u.profile.role === 'admin'
                              ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                              : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                          }`}
                        >
                          {u.profile.role || 'trainer'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-400">
                        {(u.wallet.coins || 0).toLocaleString()} coins
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-emerald-400">
                        ${u.totalTcgFundsUsd.toFixed(2)} USD
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        {u.vaultCardCount} cards
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-300">
                        {u.wallet.packsOpened || 0} packs
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => {
                            setSelectedUserForCoins(u);
                            setAdjustActionType('grant');
                            setCoinAdjustmentAmount('25000');
                            setCoinAdjustmentReason('Promotional coin grant');
                            setAdjustMessage(null);
                          }}
                          className="px-3 py-1.5 text-xs font-bold text-amber-300 hover:text-slate-950 bg-amber-500/15 hover:bg-amber-400 border border-amber-500/40 rounded-lg transition-all"
                        >
                          Adjust Coins
                        </button>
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
                      Adjust Wallet: {selectedUserForCoins.profile.username}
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
                    <label className="text-xs text-slate-300 font-semibold mb-1 block">Coin Amount</label>
                    <input
                      type="number"
                      step="1000"
                      value={coinAdjustmentAmount}
                      onChange={(e) => setCoinAdjustmentAmount(e.target.value)}
                      className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-white font-mono text-sm focus:border-amber-400 focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="text-xs text-slate-300 font-semibold mb-1 block">Audit Reason</label>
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
                        adjustMessage.error ? 'bg-rose-950/80 text-rose-300 border border-rose-500/40' : 'bg-emerald-950/80 text-emerald-300 border border-emerald-500/40'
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
                      onClick={handleExecuteCoinAdjustment}
                      className="flex-1 py-2 text-sm font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 rounded-xl shadow-lg"
                    >
                      Confirm Adjustment
                    </button>
                  </div>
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
                  Live Financial & Card Rip Audit Ledger
                </h2>
                <p className="text-sm text-slate-400">
                  Chronological, tamper-evident audit record of every cash deposit, pack opening, and card sellback.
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
                  onClick={() => {
                    if (confirm('Clear audit log history?')) {
                      clearAuditLedger();
                      refreshData();
                    }
                  }}
                  className="px-3 py-2 text-xs font-semibold text-rose-400 hover:text-rose-300 bg-rose-950/40 hover:bg-rose-900/40 rounded-xl transition-all"
                >
                  Clear Logs
                </button>
              </div>
            </div>

            {/* Filter and Search Bar */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
                {(['all', 'deposit', 'pack_rip', 'sellback', 'admin_grant'] as const).map((filter) => (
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
                  placeholder="Filter reference ID, user, notes..."
                  value={ledgerSearch}
                  onChange={(e) => setLedgerSearch(e.target.value)}
                  className="w-full pl-9 pr-4 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-white placeholder-slate-500 focus:outline-none focus:border-amber-400"
                />
              </div>
            </div>

            {/* Ledger Records Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950/80 font-mono uppercase text-slate-400 border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Event Type</th>
                    <th className="py-3 px-4">User</th>
                    <th className="py-3 px-4">Gateway / Ref</th>
                    <th className="py-3 px-4">USD</th>
                    <th className="py-3 px-4">PokéCoins</th>
                    <th className="py-3 px-4">Details</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-sans">
                  {filteredLedger.map((row) => (
                    <tr key={row.id} className="hover:bg-slate-800/30 transition-colors">
                      <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">
                        {new Date(row.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                        <span className="block text-[10px] text-slate-500">
                          {new Date(row.timestamp).toLocaleDateString()}
                        </span>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded font-mono font-bold uppercase text-[10px] ${
                            row.type === 'deposit'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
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
                          <span className="text-amber-300">{row.paymentReference}</span>
                        ) : (
                          row.gateway || 'internal'
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-emerald-400 whitespace-nowrap">
                        {row.amountUsd ? `$${row.amountUsd.toFixed(2)}` : '—'}
                      </td>
                      <td className="py-3 px-4 font-mono font-bold text-amber-400 whitespace-nowrap">
                        {row.amountCoins ? `${row.amountCoins > 0 ? '+' : ''}${row.amountCoins.toLocaleString()}` : '0'}
                      </td>
                      <td className="py-3 px-4 text-slate-300 max-w-xs truncate" title={row.details}>
                        {row.details}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        <span className="px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300 font-mono text-[10px] uppercase">
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredLedger.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-slate-500">
                        No transactions found matching your criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 5: GATEWAYS & PAYOUTS */}
        {activeTab === 'gateways' && (
          <div className="space-y-6">
            {/* Top Gateway Info Banner */}
            <div className="bg-gradient-to-r from-slate-900 via-amber-950/30 to-slate-900 border border-amber-500/30 rounded-2xl p-6 shadow-xl relative overflow-hidden">
              <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Multi-Chain Direct Settlement Active
                    </span>
                    <span className="px-2 py-0.5 rounded text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/30 font-semibold">
                      7 Blockchains Supported (BTC, SOL, ETH, USDT, DOGE, XRP, SUI)
                    </span>
                  </div>
                  <h2 className="text-xl font-black text-white font-display">
                    Multi-Chain Crypto Gateway & Treasury Hub
                  </h2>
                  <p className="text-sm text-slate-300 max-w-2xl mt-1">
                    Connect your real crypto addresses below. When players purchase PokéCoins ($25 minimum deposit floor), transactions settle directly on-chain into your personal or corporate cold-storage wallets with zero intermediary chargebacks or processor escrow holds.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => handleSaveCryptoGateway()}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-500 to-amber-400 hover:from-amber-400 hover:to-amber-300 text-slate-950 shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.02]"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save All 7 Crypto Wallets</span>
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
            </div>

            {/* Test Handshake Feedback Banner */}
            {testResult && (
              <div
                className={`p-4 rounded-2xl border flex items-start gap-3 transition-all ${
                  testResult.success
                    ? 'bg-emerald-950/40 border-emerald-500/40 text-emerald-200'
                    : 'bg-rose-950/40 border-rose-500/40 text-rose-200'
                }`}
              >
                {testResult.success ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <div className="font-bold text-sm">
                    Crypto Blockchain Gateway Handshake:{' '}
                    {testResult.success ? 'Ready & Verified' : 'Configuration Notice'}
                  </div>
                  <div className="text-xs mt-0.5 text-slate-300">{testResult.message}</div>
                </div>
                <button
                  onClick={() => setTestResult(null)}
                  className="text-xs text-slate-400 hover:text-white underline"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* CARD 0: DIRECT CRYPTO RECEIVING WALLETS (EXCLUSIVE STORE PAYMENT METHOD) */}
            <div className="bg-slate-900/95 border border-amber-500/40 rounded-2xl p-6 shadow-2xl relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4 mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
                    <Coins className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-black text-white text-lg font-display">
                        Crypto Direct Receiving Wallets (7 Active Blockchains)
                      </h3>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/40">
                        Primary Store Gateway
                      </span>
                    </div>
                    <p className="text-xs text-slate-400">
                      Customer deposits on the store flow directly into your personal or corporate cold/hot wallets across all 7 chains.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={testingGateway === 'crypto'}
                    onClick={handleRunCryptoHandshake}
                    className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 transition-all disabled:opacity-50"
                  >
                    {testingGateway === 'crypto' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>Test 7-Chain Handshake</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSaveCryptoGateway()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 shadow-md shadow-amber-500/20 transition-all"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Save Crypto Wallets</span>
                  </button>
                </div>
              </div>

              {/* 7 Coin Inputs Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* SOL */}
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#14F195]" />
                      SOL (Solana Mainnet-Beta)
                    </span>
                    <span className="text-[10px] font-mono text-emerald-400 font-semibold">$182.50 / SOL</span>
                  </div>
                  <input
                    type="text"
                    value={cryptoSettings.SOL}
                    onChange={(e) =>
                      setCryptoSettings((prev) => ({ ...prev, SOL: e.target.value.trim() }))
                    }
                    placeholder="Solana wallet address..."
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* BTC */}
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#F7931A]" />
                      BTC (Bitcoin Core / SegWit)
                    </span>
                    <span className="text-[10px] font-mono text-amber-400 font-semibold">$94,800.00 / BTC</span>
                  </div>
                  <input
                    type="text"
                    value={cryptoSettings.BTC}
                    onChange={(e) =>
                      setCryptoSettings((prev) => ({ ...prev, BTC: e.target.value.trim() }))
                    }
                    placeholder="Bitcoin wallet address..."
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* ETH */}
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#627EEA]" />
                      ETH (Ethereum ERC-20)
                    </span>
                    <span className="text-[10px] font-mono text-indigo-400 font-semibold">$3,450.00 / ETH</span>
                  </div>
                  <input
                    type="text"
                    value={cryptoSettings.ETH}
                    onChange={(e) =>
                      setCryptoSettings((prev) => ({ ...prev, ETH: e.target.value.trim() }))
                    }
                    placeholder="Ethereum 0x address..."
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* USDT */}
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#26A17B]" />
                      USDT (Tether Multi-Network)
                    </span>
                    <span className="text-[10px] font-mono text-teal-400 font-semibold">$1.00 / USDT</span>
                  </div>
                  <input
                    type="text"
                    value={cryptoSettings.USDT}
                    onChange={(e) =>
                      setCryptoSettings((prev) => ({ ...prev, USDT: e.target.value.trim() }))
                    }
                    placeholder="USDT receiving address (TRC-20, Solana, ERC-20)..."
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* DOGE */}
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#C2A633]" />
                      DOGE (Dogecoin Mainnet)
                    </span>
                    <span className="text-[10px] font-mono text-yellow-400 font-semibold">$0.225 / DOGE</span>
                  </div>
                  <input
                    type="text"
                    value={cryptoSettings.DOGE}
                    onChange={(e) =>
                      setCryptoSettings((prev) => ({ ...prev, DOGE: e.target.value.trim() }))
                    }
                    placeholder="Dogecoin address..."
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* SUI */}
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#4DA2FF]" />
                      SUI (Sui Mainnet)
                    </span>
                    <span className="text-[10px] font-mono text-blue-400 font-semibold">$3.25 / SUI</span>
                  </div>
                  <input
                    type="text"
                    value={cryptoSettings.SUI}
                    onChange={(e) =>
                      setCryptoSettings((prev) => ({ ...prev, SUI: e.target.value.trim() }))
                    }
                    placeholder="Sui 0x address..."
                    className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
                  />
                </div>

                {/* XRP + Tag */}
                <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 space-y-1.5 md:col-span-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-white flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#00AAE4]" />
                      XRP (XRP Ledger Address & Destination Tag)
                    </span>
                    <span className="text-[10px] font-mono text-sky-400 font-semibold">$1.48 / XRP</span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                    <div className="md:col-span-2">
                      <label className="text-[10px] text-slate-400 block mb-1">Receiving XRP Wallet Address</label>
                      <input
                        type="text"
                        value={cryptoSettings.XRP}
                        onChange={(e) =>
                          setCryptoSettings((prev) => ({ ...prev, XRP: e.target.value.trim() }))
                        }
                        placeholder="XRP r... address"
                        className="w-full bg-slate-900 border border-slate-700/80 rounded-lg px-3 py-2 text-xs font-mono text-slate-200 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] text-amber-300 block mb-1 font-semibold">Destination Tag / Memo</label>
                      <input
                        type="text"
                        value={cryptoSettings.XRP_TAG || ''}
                        onChange={(e) =>
                          setCryptoSettings((prev) => ({ ...prev, XRP_TAG: e.target.value.trim() }))
                        }
                        placeholder="e.g. 108492"
                        className="w-full bg-slate-900 border border-amber-500/40 rounded-lg px-3 py-2 text-xs font-mono font-bold text-amber-300 focus:outline-none focus:border-amber-400"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Multi-Chain Liquidity & Cold-Storage Settlement Guide */}
            <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/20 border border-amber-500/30 flex items-center justify-center">
                  <Coins className="w-5 h-5 text-amber-400" />
                </div>
                <div>
                  <h3 className="font-bold text-white text-base">
                    Direct Multi-Chain Settlement & Custody Engine
                  </h3>
                  <p className="text-xs text-slate-400">
                    Peer-to-peer on-chain architecture: all customer deposits settle directly into your designated wallets across all 7 chains.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5 mb-1">
                    <span className="w-2 h-2 rounded-full bg-[#F7931A]" />
                    <span>Bitcoin Core (BTC)</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    Native SegWit (P2WPKH) and Taproot. Zero payment gateway holds or chargeback exposure.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="font-bold text-emerald-300 flex items-center gap-1.5 mb-1">
                    <span className="w-2 h-2 rounded-full bg-[#14F195]" />
                    <span>Solana (SOL)</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    Sub-second (~400ms) finality with micro gas fees. Instant player wallet crediting.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="font-bold text-indigo-300 flex items-center gap-1.5 mb-1">
                    <span className="w-2 h-2 rounded-full bg-[#627EEA]" />
                    <span>Ethereum & USDT</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    ERC-20 and multi-network USDT backed 1:1 by liquid cash reserves.
                  </p>
                </div>

                <div className="p-3.5 rounded-xl bg-slate-950/60 border border-slate-800">
                  <div className="font-bold text-sky-300 flex items-center gap-1.5 mb-1">
                    <span className="w-2 h-2 rounded-full bg-[#00AAE4]" />
                    <span>XRP, DOGE & SUI</span>
                  </div>
                  <p className="text-slate-400 text-[11px] leading-relaxed">
                    XRP Ledger 3-5s consensus with destination tags, Doge peer-to-peer, and Sui parallel Move VM.
                  </p>
                </div>
              </div>
            </div>

            {/* PLAYER CRYPTO DEPOSITS AUDIT TABLE */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <h3 className="font-bold text-white text-base flex items-center gap-2">
                    On-Chain Player Crypto Deposit Receipts
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                      {ledger.filter((l) => l.type === 'deposit').length} DEPOSITS
                    </span>
                  </h3>
                  <p className="text-xs text-slate-400">
                    Real-time ledger of verified on-chain deposits and PokéCoin conversions ($25.00 minimum floor)
                  </p>
                </div>

                <button
                  onClick={() => {
                    const deposits = ledger.filter((l) => l.type === 'deposit');
                    const headers = ['Transaction ID', 'Date', 'User ID', 'Username', 'USD Amount', 'Coins Credited', 'Reference', 'Status'];
                    const rows = deposits.map((d) => [
                      d.id,
                      new Date(d.timestamp).toISOString(),
                      d.userId,
                      '"' + d.username + '"',
                      (d.amountUsd || 0).toFixed(2),
                      d.amountCoins,
                      '"' + (d.paymentReference || 'N/A') + '"',
                      d.status,
                    ]);
                    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
                    const encodedUri = encodeURI(csvContent);
                    const link = document.createElement('a');
                    link.setAttribute('href', encodedUri);
                    link.setAttribute('download', `pokemint-crypto-deposits-${new Date().toISOString().slice(0, 10)}.csv`);
                    document.body.appendChild(link);
                    link.click();
                    link.remove();
                  }}
                  disabled={ledger.filter((l) => l.type === 'deposit').length === 0}
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 disabled:opacity-40 px-3 py-2 rounded-xl border border-slate-700 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export Crypto Ledger CSV</span>
                </button>
              </div>

              {/* Invoices Table */}
              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-950/80 text-slate-400 font-mono uppercase border-b border-slate-800">
                    <tr>
                      <th className="py-2.5 px-4">Receipt / Tx</th>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Player</th>
                      <th className="py-2.5 px-4">USD Value</th>
                      <th className="py-2.5 px-4">PokéCoins Minted</th>
                      <th className="py-2.5 px-4">Network / Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {ledger
                      .filter((l) => l.type === 'deposit')
                      .map((dep) => (
                        <tr key={dep.id} className="hover:bg-slate-800/30 transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-amber-400">
                            {dep.paymentReference || dep.id.slice(0, 14)}
                          </td>
                          <td className="py-3 px-4 text-slate-400 font-mono whitespace-nowrap">
                            {new Date(dep.timestamp).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </td>
                          <td className="py-3 px-4">
                            <div className="font-semibold text-white">{dep.username}</div>
                            <div className="text-[11px] text-slate-500 font-mono">{dep.details}</div>
                          </td>
                          <td className="py-3 px-4 font-mono font-bold text-emerald-400">
                            ${(dep.amountUsd || 0).toFixed(2)} USD
                          </td>
                          <td className="py-3 px-4 font-mono text-amber-300">
                            +{dep.amountCoins.toLocaleString()}
                          </td>
                          <td className="py-3 px-4">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                              {dep.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    {ledger.filter((l) => l.type === 'deposit').length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-slate-500">
                          No crypto deposits recorded yet. Player on-chain deposits ($25+ floor) will appear here automatically.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};