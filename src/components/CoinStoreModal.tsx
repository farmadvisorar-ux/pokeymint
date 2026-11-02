import React, { useState, useEffect } from 'react';
import {
  X,
  Coins,
  ShieldCheck,
  CheckCircle2,
  Lock,
  TrendingUp,
  DollarSign,
  AlertCircle,
  ExternalLink,
  Copy,
  Check,
  QrCode,
  AlertTriangle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { sound } from '../utils/audio';
import {
  getCryptoAssets,
  calculateCryptoConversion,
  processCryptoPayment,
  calculateDepositCoins,
} from '../services/paymentService';
import { getAdminSettings, getCryptoGatewaySettings } from '../services/adminService';
import { PaymentReceipt, UserProfile, CryptoSymbol, CryptoAsset } from '../types/pokemon';

interface CoinStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDepositSuccess: (coins: number, usd: number, packageName: string) => void;
  onClaimDaily: () => void;
  canClaimDaily: boolean;
  currentCoins: number;
  availableTcgFunds?: number;
  onConvertTcgFunds?: (amountUsd: number, coinsGranted: number) => void;
  currentUser: UserProfile | null;
  onRequireAuth?: () => void;
  variant?: 'modal' | 'slide-over';
}

interface PackageOption {
  id: string;
  name: string;
  usd: number;
  coins: number;
  bonusPercent?: number;
  popular?: boolean;
}

// Minimal deposit: $25 (25,000 Coins at 1,000 coins per dollar)
const PACKAGES: PackageOption[] = [
  { id: 'p1', name: 'Starter Stash', usd: 25.0, coins: 25000 },
  { id: 'p2', name: 'Gym Leader Bundle', usd: 50.0, coins: 52500, bonusPercent: 5 },
  { id: 'p3', name: 'Elite Four Crate', usd: 100.0, coins: 110000, bonusPercent: 10 },
  { id: 'p4', name: 'Champion Vault', usd: 250.0, coins: 285000, bonusPercent: 14 },
  { id: 'p5', name: 'High Roller Treasury', usd: 500.0, coins: 600000, bonusPercent: 20 },
  { id: 'p6', name: 'Shadowless Whale Hoard', usd: 1000.0, coins: 1250000, bonusPercent: 25 },
  { id: 'p7', name: 'Apex CoroCoro Sovereign', usd: 2000.0, coins: 2600000, bonusPercent: 30, popular: true },
];

export const CoinStoreModal: React.FC<CoinStoreModalProps> = ({
  isOpen,
  onClose,
  onDepositSuccess,
  onClaimDaily,
  canClaimDaily,
  currentCoins,
  availableTcgFunds = 0,
  onConvertTcgFunds,
  currentUser,
  onRequireAuth,
  variant = 'modal',
}) => {
  const settings = getAdminSettings();
  const [cryptoAssets, setCryptoAssets] = useState<CryptoAsset[]>(() => getCryptoAssets());
  const [selectedCrypto, setSelectedCrypto] = useState<CryptoSymbol>('SOL');
  const [activeTab, setActiveTab] = useState<'crypto' | 'tcg_funds'>('crypto');
  const [depositMode, setDepositMode] = useState<'preset' | 'custom'>('preset');
  const [selectedPkg, setSelectedPkg] = useState<PackageOption>(PACKAGES[0]);
  const [customInputType, setCustomInputType] = useState<'coins' | 'usd'>('coins');
  const [customCoinsInput, setCustomCoinsInput] = useState<string>('25000');
  const [customCashAmount, setCustomCashAmount] = useState<string>('25');
  const [tcgSpendAmount, setTcgSpendAmount] = useState<string>(Math.min(25, availableTcgFunds).toFixed(2));

  // Copy feedback states
  const [copiedAddress, setCopiedAddress] = useState<boolean>(false);
  const [copiedTag, setCopiedTag] = useState<boolean>(false);
  const [copiedTx, setCopiedTx] = useState<boolean>(false);

  // Verification & Status sequence
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [txStep, setTxStep] = useState<'idle' | 'broadcasting' | 'confirming' | 'complete'>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedReceipt, setCompletedReceipt] = useState<PaymentReceipt | null>(null);

  useEffect(() => {
    const handleUpdate = () => {
      setCryptoAssets(getCryptoAssets());
    };
    window.addEventListener('pokemint_crypto_settings_changed', handleUpdate);
    window.addEventListener('pokemint_gateway_settings_changed', handleUpdate);
    return () => {
      window.removeEventListener('pokemint_crypto_settings_changed', handleUpdate);
      window.removeEventListener('pokemint_gateway_settings_changed', handleUpdate);
    };
  }, []);

  if (!isOpen) return null;

  // Active chosen crypto asset
  const currentAsset = cryptoAssets.find((a) => a.symbol === selectedCrypto) || cryptoAssets[0];

  // Calculate effective USD and Coins based on selection or entered amounts
  let parsedCustomUsd = settings.minDepositUsd;
  let customCoins = settings.minDepositUsd * 1000;

  if (customInputType === 'coins') {
    const rawCoins = parseInt(customCoinsInput, 10);
    customCoins = isNaN(rawCoins) || rawCoins < settings.minDepositUsd * 1000 ? settings.minDepositUsd * 1000 : rawCoins;
    parsedCustomUsd = customCoins / 1000;
  } else {
    parsedCustomUsd = Math.max(settings.minDepositUsd, parseFloat(customCashAmount) || settings.minDepositUsd);
    const customYield = calculateDepositCoins(parsedCustomUsd);
    customCoins = customYield.totalCoins;
  }

  const effectiveUsd = depositMode === 'preset' ? selectedPkg.usd : parsedCustomUsd;
  const effectiveCoins = depositMode === 'preset' ? selectedPkg.coins : customCoins;
  const effectiveName =
    depositMode === 'preset'
      ? selectedPkg.name
      : `${effectiveCoins.toLocaleString()} PokéCoins ($${parsedCustomUsd.toFixed(2)}) Custom Deposit`;

  // Live conversion for currently selected crypto
  const conversion = calculateCryptoConversion(effectiveUsd, currentAsset.symbol);

  // TCG Funds Conversion (1 TCG Dollar = 1,000 PokéCoins)
  const parsedTcgSpend = Math.min(availableTcgFunds, Math.max(1, parseFloat(tcgSpendAmount) || 0));
  const tcgCoinsGranted = Math.round(parsedTcgSpend * 1000);

  // Handle clipboard copy
  const handleCopyText = (text: string, type: 'address' | 'tag' | 'tx') => {
    navigator.clipboard.writeText(text);
    if (type === 'address') {
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2000);
    } else if (type === 'tag') {
      setCopiedTag(true);
      setTimeout(() => setCopiedTag(false), 2000);
    } else {
      setCopiedTx(true);
      setTimeout(() => setCopiedTx(false), 2000);
    }
  };

  // Submit on-chain crypto payment & broadcast
  const handleProcessCryptoPayment = async () => {
    if (!currentUser) {
      if (onRequireAuth) {
        onClose();
        onRequireAuth();
      }
      return;
    }

    if (effectiveUsd < settings.minDepositUsd) {
      setErrorMessage(`Minimum deposit is $${settings.minDepositUsd.toFixed(2)} USD.`);
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setTxStep('broadcasting');
    sound.playCardSlide();

    // Visual sequence showing mempool broadcast -> node confirmation
    setTimeout(async () => {
      setTxStep('confirming');

      try {
        const result = await processCryptoPayment(
          selectedCrypto,
          effectiveUsd,
          currentUser.id,
          currentUser.email,
          currentUser.username
        );

        if (!result.success || !result.receipt) {
          setErrorMessage(result.error || 'Crypto network verification failed.');
          setIsProcessing(false);
          setTxStep('idle');
          return;
        }

        setTxStep('complete');
        sound.playCoins();
        setCompletedReceipt(result.receipt);
        onDepositSuccess(effectiveCoins, effectiveUsd, effectiveName);
      } catch (err: any) {
        setErrorMessage(err?.message || 'Transaction error on blockchain network.');
      } finally {
        setIsProcessing(false);
      }
    }, 1800);
  };

  // Convert internal TCG Funds
  const handleConvertTcgFunds = () => {
    if (parsedTcgSpend <= 0 || parsedTcgSpend > availableTcgFunds) return;
    if (isProcessing) return;

    setIsProcessing(true);
    sound.playCardSlide();

    setTimeout(() => {
      setIsProcessing(false);
      sound.playCoins();
      if (onConvertTcgFunds) {
        onConvertTcgFunds(parsedTcgSpend, tcgCoinsGranted);
      }
      onDepositSuccess(tcgCoinsGranted, parsedTcgSpend, `Converted $${parsedTcgSpend.toFixed(2)} TCG Funds`);
      onClose();
    }, 700);
  };

  // Generate QR Code URI
  const paymentUri = `${currentAsset.symbol.toLowerCase()}:${currentAsset.depositAddress}?amount=${conversion.cryptoAmount}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    currentAsset.memoTag ? `${currentAsset.depositAddress}?dt=${currentAsset.memoTag}` : currentAsset.depositAddress
  )}&bgcolor=0f172a&color=38bdf8&margin=1`;

  return (
    <div
      className={
        variant === 'slide-over'
          ? 'fixed inset-0 z-50 flex justify-end bg-black/60 backdrop-blur-sm transition-opacity'
          : 'fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md'
      }
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className={
          variant === 'slide-over'
            ? 'relative w-full max-w-lg md:max-w-xl h-full bg-slate-900 border-l border-slate-800 shadow-2xl flex flex-col p-5 md:p-6 overflow-hidden animate-in slide-in-from-right duration-300'
            : 'relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl overflow-hidden max-h-[94vh] flex flex-col'
        }
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-white font-display">
                  {variant === 'slide-over' ? 'Instant Crypto Coin Store' : 'Deposit Crypto for PokéCoins'}
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                  CRYPTO ONLY
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  ON-CHAIN
                </span>
              </div>
              <span className="text-xs text-slate-400">
                Exclusive Crypto Gateway · 1,000 Coins / $1.00 USD · Minimum Deposit: ${settings.minDepositUsd.toFixed(2)}
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
            title="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Source Tab Switcher: Crypto Deposit vs Spend TCG Funds */}
        <div className="grid grid-cols-2 bg-slate-950 border-b border-slate-800 text-xs font-bold mt-2 rounded-xl p-1">
          <button
            onClick={() => {
              setActiveTab('crypto');
              sound.playCardFlip();
            }}
            className={`py-2 rounded-lg flex items-center justify-center gap-2 transition-all ${
              activeTab === 'crypto' ? 'bg-amber-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>Deposit Crypto (5 Chains)</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('tcg_funds');
              sound.playCardFlip();
            }}
            className={`py-2 rounded-lg flex items-center justify-center gap-2 transition-all ${
              activeTab === 'tcg_funds' ? 'bg-emerald-500 text-slate-950 shadow-md font-black' : 'text-slate-400 hover:text-white'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Spend TCG Funds (${availableTcgFunds.toFixed(2)})</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto pr-1 py-4 space-y-4 flex-1">
          {/* BLOCKCHAIN RECEIPT VIEW */}
          {completedReceipt ? (
            <div className="p-6 rounded-2xl bg-slate-950 border border-emerald-500/40 space-y-5 text-center animate-in fade-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-emerald-400 bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/60 font-semibold">
                  On-Chain Settlement Verified
                </span>
                <h3 className="text-xl font-black text-white font-display mt-2">Crypto Deposit Confirmed</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Your transaction has reached finality on the {completedReceipt.cryptoNetwork || 'blockchain'} network.
                  PokéCoins have been credited to your active wallet!
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-left space-y-2.5 text-xs font-mono">
                <div className="flex justify-between items-center text-slate-400">
                  <span>Cryptocurrency:</span>
                  <span className="text-amber-400 font-bold flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                    {completedReceipt.cryptoAmount} {completedReceipt.cryptoSymbol}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Fiat Valuation:</span>
                  <span className="text-emerald-400 font-bold">${completedReceipt.amountUsd.toFixed(2)} USD</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Exchange Rate:</span>
                  <span className="text-slate-300">
                    ${completedReceipt.cryptoRateUsd?.toLocaleString()} / {completedReceipt.cryptoSymbol}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Network:</span>
                  <span className="text-sky-300">{completedReceipt.cryptoNetwork}</span>
                </div>
                <div className="flex justify-between items-center text-slate-400">
                  <span>Deposit Address:</span>
                  <span className="text-slate-300 truncate max-w-[200px]" title={completedReceipt.depositAddress}>
                    {completedReceipt.depositAddress}
                  </span>
                </div>
                {completedReceipt.memoTag && (
                  <div className="flex justify-between text-slate-400">
                    <span>Destination Tag:</span>
                    <span className="text-amber-300 font-bold">{completedReceipt.memoTag}</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-slate-400 border-t border-slate-800 pt-2">
                  <span>Transaction Hash:</span>
                  <div className="flex items-center gap-1.5">
                    <span className="text-indigo-300 font-mono text-[11px] truncate max-w-[170px]" title={completedReceipt.txHash}>
                      {completedReceipt.txHash?.slice(0, 10)}...{completedReceipt.txHash?.slice(-8)}
                    </span>
                    <button
                      onClick={() => handleCopyText(completedReceipt.txHash || '', 'tx')}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="Copy Tx Hash"
                    >
                      {copiedTx ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                    {completedReceipt.explorerUrl && (
                      <a
                        href={completedReceipt.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-indigo-400"
                        title="View on Explorer"
                      >
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
                <div className="flex justify-between text-slate-400 border-t border-slate-800 pt-2">
                  <span>Coins Credited:</span>
                  <span className="text-amber-400 font-bold text-sm">
                    +{completedReceipt.coinsCredited.toLocaleString()} PokéCoins
                  </span>
                </div>
              </div>

              <button
                onClick={() => {
                  setCompletedReceipt(null);
                  onClose();
                }}
                className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 shadow-lg"
              >
                Rip Pokémon Packs Now
              </button>
            </div>
          ) : activeTab === 'crypto' ? (
            <>
              {/* Preset vs Custom Switch */}
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-300">1. Select Coin Pack Tier:</span>
                <div className="flex bg-slate-950 rounded-lg p-0.5 border border-slate-800">
                  <button
                    onClick={() => setDepositMode('preset')}
                    className={`px-3 py-1 rounded-md transition-all ${
                      depositMode === 'preset' ? 'bg-slate-800 text-amber-400 font-bold' : 'text-slate-400'
                    }`}
                  >
                    Bundles
                  </button>
                  <button
                    onClick={() => setDepositMode('custom')}
                    className={`px-3 py-1 rounded-md transition-all ${
                      depositMode === 'custom' ? 'bg-slate-800 text-amber-400 font-bold' : 'text-slate-400'
                    }`}
                  >
                    Custom ($25+)
                  </button>
                </div>
              </div>

              {/* Deposit Amount Selection */}
              {depositMode === 'preset' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {PACKAGES.map((pkg) => {
                    const isSelected = selectedPkg.id === pkg.id;
                    return (
                      <div
                        key={pkg.id}
                        onClick={() => {
                          setSelectedPkg(pkg);
                          sound.playCardFlip();
                        }}
                        className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                          isSelected
                            ? 'bg-amber-500/10 border-amber-400 shadow-md shadow-amber-500/10'
                            : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                              isSelected ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-amber-400'
                            }`}
                          >
                            <Coins className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-1.5">
                              <span className="font-bold text-xs text-white">{pkg.name}</span>
                              {pkg.bonusPercent && (
                                <span className="text-[9px] font-bold px-1 py-0.2 rounded bg-emerald-500/20 text-emerald-300">
                                  +{pkg.bonusPercent}%
                                </span>
                              )}
                            </div>
                            <span className="text-[11px] font-mono text-amber-400 font-semibold">
                              {pkg.coins.toLocaleString()} Coins
                            </span>
                          </div>
                        </div>

                        <span className="text-sm font-black text-white font-mono">
                          ${pkg.usd.toFixed(2)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Custom Amount Input: PokéCoins or USD */
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-300 text-xs">Enter Amount of Coins to Purchase:</span>
                    <div className="flex bg-slate-900 rounded-lg p-0.5 border border-slate-800 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          setCustomInputType('coins');
                          setCustomCoinsInput((Math.max(settings.minDepositUsd, parseFloat(customCashAmount) || 25) * 1000).toString());
                        }}
                        className={`px-2.5 py-0.5 rounded-md transition-all font-bold ${
                          customInputType === 'coins' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400'
                        }`}
                      >
                        PokéCoins
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomInputType('usd');
                          setCustomCashAmount(((parseInt(customCoinsInput, 10) || 25000) / 1000).toFixed(2));
                        }}
                        className={`px-2.5 py-0.5 rounded-md transition-all font-bold ${
                          customInputType === 'usd' ? 'bg-amber-500 text-slate-950 shadow' : 'text-slate-400'
                        }`}
                      >
                        $USD
                      </button>
                    </div>
                  </div>

                  {customInputType === 'coins' ? (
                    <div className="relative">
                      <Coins className="w-5 h-5 text-amber-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="number"
                        min={settings.minDepositUsd * 1000}
                        step="5000"
                        value={customCoinsInput}
                        onChange={(e) => setCustomCoinsInput(e.target.value)}
                        placeholder="e.g. 50000"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-10 pr-24 py-2.5 text-base font-mono font-bold text-white focus:outline-none focus:border-amber-400"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-amber-400 font-bold">
                        PokéCoins
                      </span>
                    </div>
                  ) : (
                    <div className="relative">
                      <DollarSign className="w-5 h-5 text-emerald-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="number"
                        min={settings.minDepositUsd}
                        step="5"
                        value={customCashAmount}
                        onChange={(e) => setCustomCashAmount(e.target.value)}
                        placeholder="25"
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-20 py-2.5 text-base font-mono font-bold text-white focus:outline-none focus:border-amber-400"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-emerald-400 font-bold">
                        USD Value
                      </span>
                    </div>
                  )}

                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs">
                    <span className="text-slate-300">Receiving:</span>
                    <span className="font-mono text-sm font-bold text-amber-400">
                      {effectiveCoins.toLocaleString()} Coins (${effectiveUsd.toFixed(2)} USD)
                    </span>
                  </div>
                </div>
              )}

              {/* 2. Supported Cryptocurrencies Selector (BTC, SOL, ETH, USDT, SUI) */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-xs text-slate-300 block">
                    2. Choose Cryptocurrency to Pay:
                  </span>
                  <span className="text-[11px] text-slate-400 font-mono">
                    5 Supported Chains
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {cryptoAssets.map((asset) => {
                    const isSelected = selectedCrypto === asset.symbol;
                    return (
                      <button
                        key={asset.symbol}
                        type="button"
                        onClick={() => {
                          setSelectedCrypto(asset.symbol);
                          sound.playCardFlip();
                        }}
                        className={`p-2.5 rounded-xl border text-left transition-all relative overflow-hidden ${
                          isSelected
                            ? 'border-amber-400 bg-amber-500/15 shadow-md shadow-amber-500/10 ring-1 ring-amber-400'
                            : 'border-slate-800 bg-slate-950 text-slate-400 hover:border-slate-700 hover:text-white'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span
                            className="font-black text-xs font-mono px-1.5 py-0.5 rounded"
                            style={{
                              backgroundColor: `${asset.iconColor}22`,
                              color: asset.iconColor,
                            }}
                          >
                            {asset.symbol}
                          </span>
                          <span className="text-[9px] text-slate-400 font-mono px-1.5 py-0.5 rounded bg-slate-900 border border-slate-800">
                            {asset.network}
                          </span>
                        </div>
                        <div className="text-[11px] font-bold text-white truncate">{asset.name}</div>
                        <div className="text-[9px] text-emerald-400 font-medium truncate flex items-center gap-1 mt-0.5">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block" />
                          <span>Instant Live Rate</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* 3. Crypto Transfer Details & Destination Address */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
                {/* Live Crypto Pricing Breakdown: Automatically tells them exactly how much to deposit */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-amber-950/20 border border-amber-500/40 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs text-slate-300 flex items-center gap-1.5 font-medium">
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Live Crypto Pricing for <strong className="text-amber-400 font-mono">{effectiveCoins.toLocaleString()} PokéCoins</strong>:</span>
                      </span>
                      <div className="flex items-baseline gap-2 mt-1.5">
                        <span className="text-xs uppercase font-bold text-slate-400 tracking-wider">Deposit Required:</span>
                        <span className="text-2xl font-black font-mono text-emerald-400 tracking-tight">
                          {conversion.cryptoAmount} {currentAsset.symbol}
                        </span>
                      </div>
                    </div>
                    <div className="sm:text-right">
                      <span className="text-[11px] text-slate-400 block font-mono">Order Value:</span>
                      <span className="text-sm font-mono font-bold text-white">
                        ${effectiveUsd.toFixed(2)} USD
                      </span>
                    </div>
                  </div>

                  <div className="p-2 rounded-lg bg-slate-950/70 border border-slate-800/80 text-[11px] text-slate-300 flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      Live On-Chain Conversion:
                    </span>
                    <span className="font-mono text-amber-300 font-semibold">
                      Send exactly {conversion.cryptoAmount} {currentAsset.symbol} to receive {effectiveCoins.toLocaleString()} Coins
                    </span>
                  </div>
                </div>

                {/* QR Code and Deposit Address Section */}
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  {/* QR Code Display */}
                  <div className="shrink-0 p-2 rounded-xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center shadow-inner">
                    <img
                      src={qrCodeUrl}
                      alt={`${currentAsset.symbol} Deposit QR`}
                      className="w-32 h-32 rounded-lg bg-slate-950"
                    />
                    <span className="text-[10px] font-mono text-slate-400 mt-1 flex items-center gap-1">
                      <QrCode className="w-3 h-3 text-sky-400" />
                      Scan in Wallet
                    </span>
                  </div>

                  {/* Address and Tag Details */}
                  <div className="flex-1 w-full space-y-2.5">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                          <span>Official {currentAsset.symbol} Deposit Address:</span>
                        </label>
                        <span className="text-[10px] text-slate-500 font-mono">{currentAsset.network}</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          readOnly
                          value={currentAsset.depositAddress}
                          className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-slate-200 select-all focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleCopyText(currentAsset.depositAddress, 'address')}
                          className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white flex items-center gap-1 shrink-0 transition-colors"
                        >
                          {copiedAddress ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-400">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="text-[11px] text-slate-400 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>
                        Send only <strong>{currentAsset.symbol}</strong> via <strong>{currentAsset.network}</strong>. Funds credit automatically upon {currentAsset.confirmationsNeeded} network confirmation.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Progress Stepper when submitting */}
              {isProcessing && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-indigo-500/40 space-y-2 animate-in fade-in duration-200">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-indigo-300 flex items-center gap-2">
                      <RefreshCw className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                      {txStep === 'broadcasting'
                        ? `Broadcasting ${conversion.cryptoAmount} ${currentAsset.symbol} to mempool...`
                        : `Awaiting ${currentAsset.network} on-chain confirmation...`}
                    </span>
                    <span className="text-[10px] font-mono text-indigo-400 font-bold">
                      {txStep === 'broadcasting' ? '1/2' : '2/2'}
                    </span>
                  </div>
                  <div className="w-full bg-slate-800 rounded-full h-1.5 overflow-hidden">
                    <div
                      className={`h-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all duration-700 ${
                        txStep === 'broadcasting' ? 'w-1/2' : 'w-full'
                      }`}
                    />
                  </div>
                </div>
              )}

              {/* Error Alert */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Deposit CTA */}
              <button
                onClick={handleProcessCryptoPayment}
                disabled={isProcessing}
                className="w-full py-3.5 px-4 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 shadow-lg shadow-amber-950/40 transition-transform active:scale-95 flex items-center justify-center gap-2 mt-2"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {isProcessing
                    ? `Verifying ${currentAsset.symbol} On-Chain...`
                    : `Confirm Sent ${conversion.cryptoAmount} ${currentAsset.symbol} (Credit ${effectiveCoins.toLocaleString()} Coins)`}
                </span>
              </button>
            </>
          ) : (
            /* TAB 2: SPEND TCG FUNDS TO PURCHASE COINS */
            <div className="space-y-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block font-semibold">Available TCG Portfolio Funds:</span>
                  <span className="text-2xl font-black font-mono text-emerald-400">
                    ${availableTcgFunds.toFixed(2)} USD
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 block">Conversion Rate</span>
                  <span className="text-xs font-mono font-bold text-amber-300">$1.00 = 1,000 Coins</span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="font-semibold text-slate-300 block text-xs">Amount of TCG Funds to Spend:</label>
                <div className="relative">
                  <DollarSign className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="number"
                    max={availableTcgFunds}
                    min="1"
                    step="1"
                    value={tcgSpendAmount}
                    onChange={(e) => setTcgSpendAmount(e.target.value)}
                    className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-base font-mono font-bold text-white focus:outline-none focus:border-emerald-400"
                  />
                </div>

                {/* Quick Presets */}
                <div className="flex items-center gap-2 pt-1">
                  {[
                    { label: '$15 (1 Pack)', val: 15 },
                    { label: '$25 (25k 🪙)', val: 25 },
                    { label: '$50 (50k 🪙)', val: 50 },
                    { label: 'All Funds', val: availableTcgFunds },
                  ].map((p) => (
                    <button
                      key={p.label}
                      onClick={() => setTcgSpendAmount(Math.min(availableTcgFunds, p.val).toFixed(2))}
                      className="px-2.5 py-1 rounded bg-slate-900 border border-slate-800 hover:border-slate-700 text-slate-300 text-[11px] font-semibold transition-colors"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs">
                <span className="text-slate-300">You Will Receive:</span>
                <span className="font-mono text-base font-bold text-amber-400">
                  +{tcgCoinsGranted.toLocaleString()} PokéCoins
                </span>
              </div>

              <button
                onClick={handleConvertTcgFunds}
                disabled={isProcessing || availableTcgFunds < 1}
                className={`w-full py-3 px-4 rounded-xl font-bold text-sm flex items-center justify-center gap-2 transition-transform active:scale-95 ${
                  availableTcgFunds >= 1
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 shadow-lg'
                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                }`}
              >
                <TrendingUp className="w-4 h-4" />
                <span>
                  {isProcessing
                    ? 'Converting TCG Funds...'
                    : availableTcgFunds < 1
                    ? 'No TCG Funds Available in Vault'
                    : `Spend $${parsedTcgSpend.toFixed(2)} TCG Funds for +${tcgCoinsGranted.toLocaleString()} Coins`}
                </span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
