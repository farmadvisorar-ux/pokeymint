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
  RefreshCw,
  Sparkles,
  Wallet,
  SearchCheck,
} from 'lucide-react';
import { sound } from '../utils/audio';
import {
  getCryptoAssets,
  calculateCryptoConversion,
  verifyOnChainSolPayment,
  calculateDepositCoins,
  fetchLiveSolGatewayInfo,
} from '../services/paymentService';
import { getAdminSettings } from '../services/adminService';
import { getInjectedSolanaWallet, payWithBrowserSolanaWallet } from '../utils/solanaWeb3';
import { useLiveSolPrice } from '../hooks/useLiveSolPrice';
import { PaymentReceipt, UserProfile, CryptoAsset, UserWallet } from '../types/pokemon';

interface CoinStoreModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDepositSuccess: (
    coins: number,
    usd: number,
    packageName: string,
    serverWallet?: UserWallet
  ) => void;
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

const PACKAGES: PackageOption[] = [
  { id: 'p1', name: 'Starter Stash', usd: 25.0, coins: 25000 },
  { id: 'p2', name: 'Gym Leader Bundle', usd: 100.0, coins: 110000, bonusPercent: 10 },
  { id: 'p3', name: 'High Roller Crate', usd: 500.0, coins: 600000, bonusPercent: 20 },
  { id: 'p4', name: 'Supernova Whale', usd: 2500.0, coins: 3250000, bonusPercent: 30 },
  { id: 'p5', name: 'Shadowless Vault', usd: 25000.0, coins: 32500000, bonusPercent: 30 },
  { id: 'p6', name: 'Apex Reserve', usd: 100000.0, coins: 130000000, bonusPercent: 30 },
  { id: 'p7', name: 'Sovereign $750K Pack', usd: 750000.0, coins: 975000000, bonusPercent: 30, popular: true },
];

export const CoinStoreModal: React.FC<CoinStoreModalProps> = ({
  isOpen,
  onClose,
  onDepositSuccess,
  availableTcgFunds = 0,
  onConvertTcgFunds,
  currentUser,
  onRequireAuth,
  variant = 'modal',
}) => {
  const settings = getAdminSettings();
  const { priceUsd: liveGlobalSolPrice, refresh: refreshGlobalSol } = useLiveSolPrice();
  const [solPriceUsd, setSolPriceUsd] = useState<number>(liveGlobalSolPrice);
  const [treasuryAddress, setTreasuryAddress] = useState<string>(
    () => getCryptoAssets()[0].depositAddress
  );
  const [latestBlockhash, setLatestBlockhash] = useState<string | null>(null);
  const [loadingSolInfo, setLoadingSolInfo] = useState<boolean>(false);

  useEffect(() => {
    if (liveGlobalSolPrice > 0) {
      setSolPriceUsd(liveGlobalSolPrice);
    }
  }, [liveGlobalSolPrice]);

  const [activeTab, setActiveTab] = useState<'crypto' | 'tcg_funds'>('crypto');
  const [depositMode, setDepositMode] = useState<'preset' | 'custom'>('preset');
  const [selectedPkg, setSelectedPkg] = useState<PackageOption>(PACKAGES[0]);
  const [customInputType, setCustomInputType] = useState<'coins' | 'usd'>('coins');
  const [customCoinsInput, setCustomCoinsInput] = useState<string>('25000');
  const [customCashAmount, setCustomCashAmount] = useState<string>('25');
  const [tcgSpendAmount, setTcgSpendAmount] = useState<string>(
    Math.min(25, availableTcgFunds).toFixed(2)
  );

  // Manual Solana Signature Input
  const [txSignatureInput, setTxSignatureInput] = useState<string>('');

  // Copy feedback states
  const [copiedAddress, setCopiedAddress] = useState<boolean>(false);
  const [copiedAmount, setCopiedAmount] = useState<boolean>(false);
  const [copiedTx, setCopiedTx] = useState<boolean>(false);

  // Verification & Status sequence
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedReceipt, setCompletedReceipt] = useState<PaymentReceipt | null>(null);

  const refreshLiveSolInfo = async () => {
    setLoadingSolInfo(true);
    try {
      const [info] = await Promise.all([fetchLiveSolGatewayInfo(), refreshGlobalSol()]);
      setSolPriceUsd(info.solPriceUsd);
      setTreasuryAddress(info.treasuryAddress);
      setLatestBlockhash(info.blockhash);
    } finally {
      setLoadingSolInfo(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      refreshLiveSolInfo();
      setErrorMessage(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const currentAsset: CryptoAsset = getCryptoAssets(solPriceUsd, treasuryAddress)[0];
  const detectedWallet = getInjectedSolanaWallet();

  // Calculate effective USD and Coins
  let parsedCustomUsd = settings.minDepositUsd;
  let customCoins = settings.minDepositUsd * 1000;

  if (customInputType === 'coins') {
    const rawCoins = parseInt(customCoinsInput, 10);
    customCoins =
      isNaN(rawCoins) || rawCoins < settings.minDepositUsd * 1000
        ? settings.minDepositUsd * 1000
        : rawCoins;
    parsedCustomUsd = customCoins / 1000;
  } else {
    parsedCustomUsd = Math.max(
      settings.minDepositUsd,
      parseFloat(customCashAmount) || settings.minDepositUsd
    );
    const customYield = calculateDepositCoins(parsedCustomUsd);
    customCoins = customYield.totalCoins;
  }

  const effectiveUsd = depositMode === 'preset' ? selectedPkg.usd : parsedCustomUsd;
  const effectiveCoins = depositMode === 'preset' ? selectedPkg.coins : customCoins;
  const effectiveName =
    depositMode === 'preset'
      ? selectedPkg.name
      : `${effectiveCoins.toLocaleString()} PokéCoins ($${parsedCustomUsd.toFixed(2)}) SOL Deposit`;

  const conversion = calculateCryptoConversion(effectiveUsd, 'SOL', solPriceUsd);

  // TCG Funds Conversion
  const parsedTcgSpend = Math.min(availableTcgFunds, Math.max(1, parseFloat(tcgSpendAmount) || 0));
  const tcgCoinsGranted = Math.round(parsedTcgSpend * 1000);

  const handleCopyText = (text: string, type: 'address' | 'amount' | 'tx') => {
    navigator.clipboard.writeText(text);
    if (type === 'address') {
      setCopiedAddress(true);
      setTimeout(() => setCopiedAddress(false), 2000);
    } else if (type === 'amount') {
      setCopiedAmount(true);
      setTimeout(() => setCopiedAmount(false), 2000);
    } else {
      setCopiedTx(true);
      setTimeout(() => setCopiedTx(false), 2000);
    }
  };

  const ensureAuthenticated = (): boolean => {
    if (!currentUser) {
      if (onRequireAuth) {
        onClose();
        onRequireAuth();
      }
      return false;
    }
    return true;
  };

  // Option A: 1-Click Pay with Phantom / Solflare Browser Wallet + Server Verification
  const handleInstantWalletPay = async () => {
    if (!ensureAuthenticated() || !currentUser) return;

    if (effectiveUsd < settings.minDepositUsd) {
      setErrorMessage(`Minimum deposit is $${settings.minDepositUsd.toFixed(2)} USD.`);
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setStatusMessage('Fetching latest Solana Mainnet blockhash...');
    sound.playCardSlide();

    try {
      const freshInfo = await fetchLiveSolGatewayInfo();
      setSolPriceUsd(freshInfo.solPriceUsd);
      setTreasuryAddress(freshInfo.treasuryAddress);
      const blockhash = freshInfo.blockhash || latestBlockhash;

      if (!blockhash) {
        throw new Error(
          'Could not retrieve Solana Mainnet blockhash. Please transfer SOL manually via the QR/address below and paste your signature.'
        );
      }

      const exactSol = parseFloat((effectiveUsd / freshInfo.solPriceUsd).toFixed(5));
      setStatusMessage(
        `Approve ${exactSol} SOL transfer in ${detectedWallet?.name || 'your Solana wallet'}...`
      );

      const { signature } = await payWithBrowserSolanaWallet(
        freshInfo.treasuryAddress,
        exactSol,
        blockhash
      );

      setTxSignatureInput(signature);
      setStatusMessage('Transaction broadcast! Verifying on Solana Mainnet...');

      // Wait briefly for Solana block confirmation before server RPC lookup
      await new Promise((r) => setTimeout(r, 2000));

      const verifyRes = await verifyOnChainSolPayment(
        signature,
        effectiveUsd,
        currentUser.id,
        currentUser.email,
        currentUser.username
      );

      if (!verifyRes.success || !verifyRes.receipt) {
        setErrorMessage(
          verifyRes.error ||
            'Transaction was sent, but confirmation is still propagating. Click "Verify On-Chain Signature" below in a few seconds.'
        );
        return;
      }

      sound.playCoins();
      setCompletedReceipt(verifyRes.receipt);
      setTxSignatureInput('');
      onDepositSuccess(
        verifyRes.coinsCredited || verifyRes.receipt.coinsCredited,
        verifyRes.usdCredited || verifyRes.receipt.amountUsd,
        effectiveName,
        verifyRes.wallet
      );
    } catch (err: any) {
      setErrorMessage(err?.message || 'Wallet transaction cancelled or failed.');
    } finally {
      setIsProcessing(false);
      setStatusMessage('');
    }
  };

  // Option B: Manual SOL Transfer + Paste On-Chain Signature / Solscan Link
  const handleVerifySignatureSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!ensureAuthenticated() || !currentUser) return;

    if (!txSignatureInput.trim()) {
      setErrorMessage(
        'Send SOL to the official deposit address first, then paste your Solana transaction signature (or Solscan link) below to verify and credit coins.'
      );
      return;
    }

    setIsProcessing(true);
    setErrorMessage(null);
    setStatusMessage('Querying Solana Mainnet-Beta RPC to verify on-chain SOL settlement...');
    sound.playCardSlide();

    try {
      const result = await verifyOnChainSolPayment(
        txSignatureInput.trim(),
        effectiveUsd,
        currentUser.id,
        currentUser.email,
        currentUser.username
      );

      if (!result.success || !result.receipt) {
        setErrorMessage(result.error || 'Solana transaction could not be verified on-chain.');
        return;
      }

      sound.playCoins();
      setCompletedReceipt(result.receipt);
      setTxSignatureInput('');
      onDepositSuccess(
        result.coinsCredited || result.receipt.coinsCredited,
        result.usdCredited || result.receipt.amountUsd,
        effectiveName,
        result.wallet
      );
    } catch (err: any) {
      setErrorMessage(err?.message || 'Network error while verifying Solana transaction.');
    } finally {
      setIsProcessing(false);
      setStatusMessage('');
    }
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
      onClose();
    }, 500);
  };

  // Solana Pay specification URI
  const solanaPayUri = `solana:${currentAsset.depositAddress}?amount=${conversion.cryptoAmount}&label=${encodeURIComponent('PokeMint')}`;
  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(
    solanaPayUri
  )}&bgcolor=0f172a&color=14f195&margin=1`;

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
            ? 'relative w-full max-w-lg md:max-w-xl h-full obsidian-modal-shell border-l border-[#14F195]/35 flex flex-col p-5 md:p-6 overflow-hidden animate-in slide-in-from-right duration-300'
            : 'relative w-full max-w-2xl obsidian-modal-shell border-beam-emerald animate-modal-spring rounded-3xl p-6 overflow-hidden max-h-[94vh] flex flex-col'
        }
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#14F195]/15 border border-[#14F195]/30 text-[#14F195]">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-black text-white font-display">
                  Deposit SOL for PokéCoins
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-[#14F195]/20 text-[#14F195] font-bold border border-[#14F195]/30">
                  SOLANA ONLY
                </span>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                  VERIFIED ON-CHAIN
                </span>
              </div>
              <span className="text-xs text-slate-400">
                Solana Mainnet-Beta · 1,000 Coins / $1.00 USD · Minimum Deposit: $
                {settings.minDepositUsd.toFixed(2)}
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

        {/* Source Tab Switcher */}
        <div className="grid grid-cols-2 bg-slate-950 border-b border-slate-800 text-xs font-bold mt-2 rounded-xl p-1">
          <button
            onClick={() => {
              setActiveTab('crypto');
              sound.playCardFlip();
            }}
            className={`py-2 rounded-lg flex items-center justify-center gap-2 transition-all ${
              activeTab === 'crypto'
                ? 'bg-[#14F195] text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>Deposit Solana (SOL)</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('tcg_funds');
              sound.playCardFlip();
            }}
            className={`py-2 rounded-lg flex items-center justify-center gap-2 transition-all ${
              activeTab === 'tcg_funds'
                ? 'bg-amber-400 text-slate-950 shadow-md font-black'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Spend TCG Funds (${availableTcgFunds.toFixed(2)})</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto pr-1 py-4 space-y-4 flex-1">
          {completedReceipt ? (
            <div className="p-6 rounded-2xl bg-slate-950 border border-[#14F195]/40 space-y-5 text-center animate-in fade-in zoom-in-95 duration-200">
              <div className="w-16 h-16 rounded-full bg-[#14F195]/20 border border-[#14F195]/40 text-[#14F195] flex items-center justify-center mx-auto shadow-lg shadow-[#14F195]/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <span className="text-[10px] font-mono uppercase tracking-widest text-[#14F195] bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-800/60 font-semibold">
                  Solana Mainnet Settlement Verified
                </span>
                <h3 className="text-xl font-black text-white font-display mt-2">
                  SOL Deposit Confirmed
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Your on-chain SOL transfer has been verified on Solana Mainnet-Beta and credited
                  to your account!
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-left space-y-2.5 text-xs font-mono">
                <div className="flex justify-between items-center text-slate-400">
                  <span>SOL Received:</span>
                  <span className="text-[#14F195] font-bold flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#14F195]" />
                    {completedReceipt.cryptoAmount} SOL
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Verified USD Value:</span>
                  <span className="text-emerald-400 font-bold">
                    $
                    {completedReceipt.amountUsd.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{' '}
                    USD
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>SOL Spot Rate:</span>
                  <span className="text-slate-300">
                    ${completedReceipt.cryptoRateUsd?.toFixed(2)} / SOL
                  </span>
                </div>
                <div className="flex justify-between items-center text-slate-400 border-t border-slate-800 pt-2">
                  <span>Solana Tx Signature:</span>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="text-indigo-300 font-mono text-[11px] truncate max-w-[170px]"
                      title={completedReceipt.txHash}
                    >
                      {completedReceipt.txHash?.slice(0, 10)}...
                      {completedReceipt.txHash?.slice(-8)}
                    </span>
                    <button
                      onClick={() => handleCopyText(completedReceipt.txHash || '', 'tx')}
                      className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                      title="Copy Signature"
                    >
                      {copiedTx ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3" />
                      )}
                    </button>
                    {completedReceipt.explorerUrl && (
                      <a
                        href={completedReceipt.explorerUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="p-1 rounded bg-slate-800 hover:bg-slate-700 text-[#14F195]"
                        title="View on Solscan"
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
                className="w-full py-3 rounded-xl font-bold text-sm bg-gradient-to-r from-[#14F195] to-emerald-400 hover:opacity-95 text-slate-950 shadow-lg"
              >
                Rip Pokémon Packs Now
              </button>
            </div>
          ) : activeTab === 'crypto' ? (
            <>
              {/* Step 1: Select Coin Pack Tier */}
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-300">1. Select Coin Pack Tier:</span>
                <div className="flex bg-slate-950 rounded-lg p-0.5 border border-slate-800">
                  <button
                    onClick={() => setDepositMode('preset')}
                    className={`px-3 py-1 rounded-md transition-all ${
                      depositMode === 'preset'
                        ? 'bg-slate-800 text-[#14F195] font-bold'
                        : 'text-slate-400'
                    }`}
                  >
                    Bundles
                  </button>
                  <button
                    onClick={() => setDepositMode('custom')}
                    className={`px-3 py-1 rounded-md transition-all ${
                      depositMode === 'custom'
                        ? 'bg-slate-800 text-[#14F195] font-bold'
                        : 'text-slate-400'
                    }`}
                  >
                    Custom ($25+)
                  </button>
                </div>
              </div>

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
                            ? 'bg-[#14F195]/10 border-[#14F195] shadow-md shadow-[#14F195]/10'
                            : 'bg-slate-950/60 border-slate-800 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs ${
                              isSelected
                                ? 'bg-[#14F195] text-slate-950'
                                : 'bg-slate-800 text-[#14F195]'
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

                        <div className="text-right">
                          <span className="text-sm font-black text-white font-mono block">
                            $
                            {pkg.usd.toLocaleString('en-US', {
                              minimumFractionDigits: pkg.usd >= 1000 ? 0 : 2,
                              maximumFractionDigits: pkg.usd >= 1000 ? 0 : 2,
                            })}
                          </span>
                          <span className="text-[10px] font-mono text-[#14F195]">
                            {(pkg.usd / solPriceUsd).toLocaleString('en-US', {
                              minimumFractionDigits: pkg.usd / solPriceUsd >= 100 ? 2 : 4,
                              maximumFractionDigits: pkg.usd / solPriceUsd >= 100 ? 2 : 4,
                            })}{' '}
                            SOL
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-300 text-xs">
                      Enter Amount of Coins to Purchase:
                    </span>
                    <div className="flex bg-slate-900 rounded-lg p-0.5 border border-slate-800 text-[11px]">
                      <button
                        type="button"
                        onClick={() => {
                          setCustomInputType('coins');
                          setCustomCoinsInput(
                            (
                              Math.max(
                                settings.minDepositUsd,
                                parseFloat(customCashAmount) || 25
                              ) * 1000
                            ).toString()
                          );
                        }}
                        className={`px-2.5 py-0.5 rounded-md transition-all font-bold ${
                          customInputType === 'coins'
                            ? 'bg-[#14F195] text-slate-950 shadow'
                            : 'text-slate-400'
                        }`}
                      >
                        PokéCoins
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomInputType('usd');
                          setCustomCashAmount(
                            ((parseInt(customCoinsInput, 10) || 25000) / 1000).toFixed(2)
                          );
                        }}
                        className={`px-2.5 py-0.5 rounded-md transition-all font-bold ${
                          customInputType === 'usd'
                            ? 'bg-[#14F195] text-slate-950 shadow'
                            : 'text-slate-400'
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
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-10 pr-24 py-2.5 text-base font-mono font-bold text-white focus:outline-none focus:border-[#14F195]"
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
                        className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-20 py-2.5 text-base font-mono font-bold text-white focus:outline-none focus:border-[#14F195]"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-mono text-emerald-400 font-bold">
                        USD Value
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Step 2: Live Solana Payment Box */}
              <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-4">
                {/* Live SOL Amount Banner */}
                <div className="p-4 rounded-xl bg-gradient-to-r from-slate-900 via-slate-900/90 to-emerald-950/30 border border-[#14F195]/40 space-y-2.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <span className="text-xs text-slate-300 flex items-center gap-1.5 font-medium">
                        <Sparkles className="w-3.5 h-3.5 text-[#14F195]" />
                        <span>
                          Exact SOL Deposit for{' '}
                          <strong className="text-amber-400 font-mono">
                            {effectiveCoins.toLocaleString()} PokéCoins
                          </strong>
                          :
                        </span>
                      </span>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className="text-2xl font-black font-mono text-[#14F195] tracking-tight">
                          {conversion.cryptoAmount} SOL
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyText(conversion.cryptoAmount, 'amount')}
                          className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 text-[10px] font-mono text-slate-300 flex items-center gap-1"
                        >
                          {copiedAmount ? (
                            <>
                              <Check className="w-3 h-3 text-[#14F195]" />
                              <span>Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>Copy SOL</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <div className="flex items-center sm:justify-end gap-1.5 text-[11px] text-slate-400 font-mono">
                        <span>Live SOL Rate: ${solPriceUsd.toFixed(2)}</span>
                        <button
                          type="button"
                          onClick={refreshLiveSolInfo}
                          className="text-slate-400 hover:text-white"
                          title="Refresh live SOL price"
                        >
                          <RefreshCw
                            className={`w-3 h-3 ${loadingSolInfo ? 'animate-spin text-[#14F195]' : ''}`}
                          />
                        </button>
                      </div>
                      <span className="text-sm font-mono font-bold text-white">
                        $
                        {effectiveUsd.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}{' '}
                        USD
                      </span>
                    </div>
                  </div>
                </div>

                {/* Option A: 1-Click Phantom / Solflare Browser Wallet Button */}
                <button
                  type="button"
                  onClick={handleInstantWalletPay}
                  disabled={isProcessing}
                  className="w-full py-3.5 px-4 rounded-xl font-black text-sm bg-gradient-to-r from-[#9945FF] via-[#7C5CFF] to-[#14F195] hover:opacity-95 text-white shadow-lg shadow-purple-950/50 transition-transform active:scale-[0.99] flex items-center justify-center gap-2.5 disabled:opacity-60 cursor-pointer"
                >
                  <Wallet className="w-4 h-4" />
                  <span>
                    {detectedWallet
                      ? `1-Click Pay ${conversion.cryptoAmount} SOL with ${detectedWallet.name}`
                      : `Connect Phantom / Solflare Wallet (${conversion.cryptoAmount} SOL)`}
                  </span>
                </button>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-slate-800" />
                  <span className="shrink-0 mx-3 text-[10px] font-mono uppercase tracking-wider text-slate-500">
                    OR SEND SOL VIA QR / ADDRESS &amp; PASTE SIGNATURE
                  </span>
                  <div className="flex-grow border-t border-slate-800" />
                </div>

                {/* QR Code & Official SOL Treasury Address */}
                <div className="flex flex-col sm:flex-row gap-4 items-center">
                  <div className="shrink-0 p-2 rounded-xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center shadow-inner">
                    <img
                      src={qrCodeUrl}
                      alt="Solana Pay QR"
                      className="w-28 h-28 rounded-lg bg-slate-950"
                    />
                    <span className="text-[10px] font-mono text-slate-400 mt-1 flex items-center gap-1">
                      <QrCode className="w-3 h-3 text-[#14F195]" />
                      Solana Pay QR
                    </span>
                  </div>

                  <div className="flex-1 w-full space-y-2.5">
                    <div>
                      <div className="flex items-center justify-between mb-1">
                        <label className="text-[11px] text-slate-400 font-semibold flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#14F195]" />
                          <span>Official SOL Deposit Address:</span>
                        </label>
                        <span className="text-[10px] text-[#14F195] font-mono">
                          Solana Mainnet-Beta
                        </span>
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
                              <Check className="w-3.5 h-3.5 text-[#14F195]" />
                              <span className="text-[#14F195]">Copied</span>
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

                    <div className="text-[11px] text-amber-300/90 bg-amber-500/10 border border-amber-500/20 rounded-lg p-2 flex items-start gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        Send <strong>SOL (Solana Mainnet) ONLY</strong> to this address. Do not send
                        other tokens or networks.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Option B: Paste Solana Transaction Signature Form */}
                <form onSubmit={handleVerifySignatureSubmit} className="space-y-2.5 pt-1">
                  <label className="text-xs font-bold text-slate-300 block">
                    2. Paste Solana Transaction Signature (or Solscan Link) to Credit Coins:
                  </label>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={txSignatureInput}
                      onChange={(e) => {
                        setTxSignatureInput(e.target.value);
                        setErrorMessage(null);
                      }}
                      placeholder="Paste Solana Tx Signature or https://solscan.io/tx/..."
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-xl px-3 py-2.5 text-xs font-mono text-white placeholder-slate-500 focus:outline-none focus:border-[#14F195]"
                    />
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="px-4 py-2.5 rounded-xl font-black text-xs bg-[#14F195] hover:bg-emerald-400 text-slate-950 shadow-md transition-all flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50 cursor-pointer"
                    >
                      <SearchCheck className="w-4 h-4" />
                      <span>Verify On-Chain &amp; Credit</span>
                    </button>
                  </div>
                </form>
              </div>

              {/* Status Progress Indicator */}
              {isProcessing && statusMessage && (
                <div className="p-3.5 rounded-xl bg-slate-950 border border-[#14F195]/40 flex items-center gap-2.5 text-xs text-[#14F195]">
                  <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                  <span className="font-semibold">{statusMessage}</span>
                </div>
              )}

              {/* Error Alert */}
              {errorMessage && (
                <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-300 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}
            </>
          ) : (
            /* TAB 2: SPEND TCG FUNDS */
            <div className="space-y-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[11px] text-slate-400 block font-semibold">
                    Available TCG Portfolio Funds:
                  </span>
                  <span className="text-2xl font-black font-mono text-emerald-400">
                    $
                    {availableTcgFunds.toLocaleString('en-US', {
                      minimumFractionDigits: 2,
                      maximumFractionDigits: 2,
                    })}{' '}
                    USD
                  </span>
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-slate-500 block">Conversion Rate</span>
                  <span className="text-xs font-mono font-bold text-amber-300">
                    $1.00 = 1,000 Coins
                  </span>
                </div>
              </div>

              <div className="space-y-2">
                <label className="font-semibold text-slate-300 block text-xs">
                  Amount of TCG Funds to Spend:
                </label>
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

                <div className="flex items-center gap-2 pt-1">
                  {[
                    { label: '$15 (1 Pack)', val: 15 },
                    { label: '$25 (25k 🪙)', val: 25 },
                    { label: '$50 (50k 🪙)', val: 50 },
                    { label: 'All Funds', val: availableTcgFunds },
                  ].map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      disabled={availableTcgFunds < 1}
                      onClick={() =>
                        setTcgSpendAmount(Math.min(availableTcgFunds, p.val).toFixed(2))
                      }
                      className="flex-1 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-semibold text-slate-300 disabled:opacity-40"
                    >
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between text-xs">
                <span className="text-slate-300">Coins Granted:</span>
                <span className="font-mono font-bold text-emerald-400 text-sm">
                  +{tcgCoinsGranted.toLocaleString()} PokéCoins
                </span>
              </div>

              <button
                onClick={handleConvertTcgFunds}
                disabled={availableTcgFunds < 1 || parsedTcgSpend <= 0 || isProcessing}
                className="w-full py-3.5 px-4 rounded-xl font-bold text-sm bg-emerald-500 hover:bg-emerald-400 disabled:opacity-40 text-slate-950 shadow-lg transition-all"
              >
                Convert ${parsedTcgSpend.toFixed(2)} TCG Funds to{' '}
                {tcgCoinsGranted.toLocaleString()} Coins
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
