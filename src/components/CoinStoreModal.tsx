import React, { useState } from 'react';
import {
  X,
  Coins,
  ShieldCheck,
  CheckCircle2,
  CreditCard,
  Lock,
  TrendingUp,
  DollarSign,
  AlertCircle,
  ExternalLink,
  Printer,
  Sparkles,
  FileText,
} from 'lucide-react';
import { sound } from '../utils/audio';
import {
  processStripeCardPayment,
  processPayPalPayment,
  detectCardBrand,
  calculateDepositCoins,
  CardPaymentInput,
} from '../services/paymentService';
import { getAdminSettings, getPaymentGatewaySettings } from '../services/adminService';
import { PaymentReceipt, UserProfile, StripeInvoice } from '../types/pokemon';
import { StripeInvoiceModal } from './StripeInvoiceModal';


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
  { id: 'p1', name: 'Starter Stash', usd: 25.0, coins: 25000, popular: true },
  { id: 'p2', name: 'Gym Leader Bundle', usd: 50.0, coins: 52500, bonusPercent: 5 },
  { id: 'p3', name: 'Elite Four Crate', usd: 100.0, coins: 110000, bonusPercent: 10 },
  { id: 'p4', name: 'Champion Vault', usd: 250.0, coins: 285000, bonusPercent: 14 },
  { id: 'p5', name: 'High Roller Treasury', usd: 500.0, coins: 600000, bonusPercent: 20 },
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
  const [gatewayConfig, setGatewayConfig] = useState(() => getPaymentGatewaySettings());
  const [activeTab, setActiveTab] = useState<'cash' | 'tcg_funds'>('cash');
  const [depositMode, setDepositMode] = useState<'preset' | 'custom'>('preset');
  const [selectedPkg, setSelectedPkg] = useState<PackageOption>(PACKAGES[0]);
  const [customCashAmount, setCustomCashAmount] = useState<string>('25');
  const [tcgSpendAmount, setTcgSpendAmount] = useState<string>(Math.min(25, availableTcgFunds).toFixed(2));
  const [paymentProvider, setPaymentProvider] = useState<'stripe' | 'paypal'>('stripe');

  React.useEffect(() => {
    const handleUpdate = () => {
      setGatewayConfig(getPaymentGatewaySettings());
    };
    window.addEventListener('pokemint_gateway_settings_changed', handleUpdate);
    return () => window.removeEventListener('pokemint_gateway_settings_changed', handleUpdate);
  }, []);


  // Stripe Card Form States
  const [nameOnCard, setNameOnCard] = useState<string>(currentUser ? currentUser.username : 'Alex Trainer');
  const [cardNumber, setCardNumber] = useState<string>('4242 4242 4242 4242');
  const [cardExpiry, setCardExpiry] = useState<string>('12/28');
  const [cardCvv, setCardCvv] = useState<string>('888');
  const [billingZip, setBillingZip] = useState<string>('90210');

  // PayPal Form States
  const [paypalEmail, setPaypalEmail] = useState<string>(currentUser ? currentUser.email : 'payer@example.com');

  // Processing & Status
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedReceipt, setCompletedReceipt] = useState<PaymentReceipt | null>(null);
  const [completedInvoice, setCompletedInvoice] = useState<StripeInvoice | null>(null);
  const [showInvoiceModal, setShowInvoiceModal] = useState<boolean>(false);

  if (!isOpen) return null;

  // Calculate effective USD and Coins
  const parsedCustomUsd = Math.max(settings.minDepositUsd, parseFloat(customCashAmount) || settings.minDepositUsd);
  const customYield = calculateDepositCoins(parsedCustomUsd);

  const effectiveUsd = depositMode === 'preset' ? selectedPkg.usd : parsedCustomUsd;
  const effectiveCoins = depositMode === 'preset' ? selectedPkg.coins : customYield.totalCoins;
  const effectiveName =
    depositMode === 'preset' ? selectedPkg.name : `$${parsedCustomUsd.toFixed(2)} Custom Deposit`;

  // TCG Funds Conversion (1 TCG Dollar = 1,000 PokéCoins)
  const parsedTcgSpend = Math.min(availableTcgFunds, Math.max(1, parseFloat(tcgSpendAmount) || 0));
  const tcgCoinsGranted = Math.round(parsedTcgSpend * 1000);

  // Card formatting
  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const raw = e.target.value.replace(/\D/g, '').slice(0, 16);
    const formatted = raw.match(/.{1,4}/g)?.join(' ') || raw;
    setCardNumber(formatted);
    setErrorMessage(null);
  };

  const detectedBrand = detectCardBrand(cardNumber);

  // Quick autofill buttons for test credentials
  const autofillVisa = () => {
    setCardNumber('4242 4242 4242 4242');
    setCardExpiry('12/28');
    setCardCvv('424');
    setBillingZip('10001');
    setErrorMessage(null);
  };

  const autofillMastercard = () => {
    setCardNumber('5555 5555 5555 4444');
    setCardExpiry('10/27');
    setCardCvv('789');
    setBillingZip('94103');
    setErrorMessage(null);
  };

  // Submit payment
  const handleProcessPayment = async () => {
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
    sound.playCardSlide();

    try {
      if (paymentProvider === 'stripe') {
        const cardInput: CardPaymentInput = {
          nameOnCard,
          cardNumber,
          expiry: cardExpiry,
          cvv: cardCvv,
          zip: billingZip,
        };

        const result = await processStripeCardPayment(
          cardInput,
          effectiveUsd,
          currentUser.id,
          currentUser.email,
          currentUser.username
        );

        if (!result.success || !result.receipt) {
          setErrorMessage(result.error || 'Payment failed. Please check your card details.');
          setIsProcessing(false);
          return;
        }

        sound.playCoins();
        setCompletedReceipt(result.receipt);
        if (result.invoice) {
          setCompletedInvoice(result.invoice);
        }
        onDepositSuccess(effectiveCoins, effectiveUsd, effectiveName);
      } else {
        // PayPal Flow
        const result = await processPayPalPayment(
          paypalEmail,
          effectiveUsd,
          currentUser.id,
          currentUser.email,
          currentUser.username
        );

        if (!result.success || !result.receipt) {
          setErrorMessage(result.error || 'PayPal authorization failed.');
          setIsProcessing(false);
          return;
        }

        sound.playCoins();
        setCompletedReceipt(result.receipt);
        onDepositSuccess(effectiveCoins, effectiveUsd, effectiveName);
      }
    } catch (err: any) {
      setErrorMessage(err?.message || 'Transaction error occurred.');
    } finally {
      setIsProcessing(false);
    }
  };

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
            : 'relative w-full max-w-xl bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-2xl overflow-hidden max-h-[94vh] flex flex-col'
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
                  {variant === 'slide-over' ? 'Quick Buy PokéCoins' : 'Deposit Cash for PokéCoins'}
                </h2>
                {variant === 'slide-over' && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 font-bold border border-amber-500/30">
                    ⚡ QUICK BUY
                  </span>
                )}
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold border border-emerald-500/30">
                  LIVE GATEWAY
                </span>
              </div>
              <span className="text-xs text-slate-400">
                {variant === 'slide-over'
                  ? 'Slide-over checkout · Coins credit immediately without resetting your pack rip'
                  : `1,000 Coins / $1.00 USD · Minimum Deposit: $${settings.minDepositUsd.toFixed(2)}`}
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

        {/* Source Tab Switcher: Cash Deposit vs Spend TCG Funds */}
        <div className="grid grid-cols-2 bg-slate-950 border-b border-slate-800 text-xs font-bold mt-2 rounded-xl p-1">
          <button
            onClick={() => {
              setActiveTab('cash');
              sound.playCardFlip();
            }}
            className={`py-2 rounded-lg flex items-center justify-center gap-2 transition-all ${
              activeTab === 'cash' ? 'bg-amber-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <DollarSign className="w-4 h-4" />
            <span>Deposit Cash ($USD)</span>
          </button>

          <button
            onClick={() => {
              setActiveTab('tcg_funds');
              sound.playCardFlip();
            }}
            className={`py-2 rounded-lg flex items-center justify-center gap-2 transition-all ${
              activeTab === 'tcg_funds' ? 'bg-emerald-500 text-slate-950 shadow-md' : 'text-slate-400 hover:text-white'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Spend TCG Funds (${availableTcgFunds.toFixed(2)})</span>
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="overflow-y-auto pr-1 py-4 space-y-4 flex-1">
          {/* RECEIPT VIEW */}
          {completedReceipt ? (
            <div className="p-6 rounded-2xl bg-slate-950 border border-emerald-500/40 space-y-5 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-500/20 border border-emerald-500/40 text-emerald-400 flex items-center justify-center mx-auto shadow-lg shadow-emerald-500/20">
                <CheckCircle2 className="w-8 h-8" />
              </div>

              <div>
                <h3 className="text-xl font-black text-white font-display">Deposit Confirmed & Settled</h3>
                <p className="text-xs text-slate-400 mt-1">
                  Your funds have cleared and PokéCoins have been added to your live wallet!
                </p>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-left space-y-2 text-xs font-mono">
                <div className="flex justify-between text-slate-400">
                  <span>Transaction ID:</span>
                  <span className="text-amber-300 font-bold">{completedReceipt.gatewayTransactionId}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Method:</span>
                  <span className="text-white">
                    {completedReceipt.paymentMethod === 'stripe_card'
                      ? `${completedReceipt.cardBrand} •••• ${completedReceipt.last4}`
                      : `PayPal (${completedReceipt.paypalPayerEmail})`}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Deposit Amount:</span>
                  <span className="text-emerald-400 font-bold">${completedReceipt.amountUsd.toFixed(2)} USD</span>
                </div>
                {completedReceipt.merchantTarget && (
                  <div className="flex justify-between text-slate-400">
                    <span>Settled To:</span>
                    <span className="text-emerald-400 font-bold truncate max-w-[220px]">
                      {completedReceipt.merchantTarget}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-400 border-t border-slate-800 pt-2">
                  <span>Coins Credited:</span>
                  <span className="text-amber-400 font-bold text-sm">
                    +{completedReceipt.coinsCredited.toLocaleString()} PokéCoins
                  </span>
                </div>
              </div>

              {completedInvoice && (
                <button
                  type="button"
                  onClick={() => setShowInvoiceModal(true)}
                  className="w-full py-2.5 rounded-xl font-bold text-xs bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-500/40 text-indigo-300 flex items-center justify-center gap-2 transition-colors"
                >
                  <FileText className="w-4 h-4 text-indigo-400" />
                  <span>View & Print Official Stripe Invoice #{completedInvoice.invoiceNumber}</span>
                </button>
              )}

              <button
                onClick={() => {
                  setCompletedReceipt(null);
                  setCompletedInvoice(null);
                  onClose();
                }}
                className="w-full py-3 rounded-xl font-bold text-sm bg-amber-400 hover:bg-amber-300 text-slate-950 shadow-lg"
              >
                Start Ripping Packs Now
              </button>
            </div>
          ) : activeTab === 'cash' ? (
            <>
              {/* Preset vs Custom Switch */}
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-300">Select Deposit Amount:</span>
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
                <div className="grid grid-cols-1 gap-2">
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
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center font-bold text-xs ${
                              isSelected ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-amber-400'
                            }`}
                          >
                            <Coins className="w-5 h-5" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-sm text-white">{pkg.name}</span>
                              {pkg.popular && (
                                <span className="text-[10px] uppercase font-bold px-1.5 py-0.2 rounded bg-amber-500 text-slate-950">
                                  Most Popular
                                </span>
                              )}
                              {pkg.bonusPercent && (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-emerald-500/20 text-emerald-300">
                                  +{pkg.bonusPercent}% Bonus
                                </span>
                              )}
                            </div>
                            <span className="text-xs font-mono text-amber-400 font-semibold">
                              {pkg.coins.toLocaleString()} Coins
                            </span>
                          </div>
                        </div>

                        <div className="text-right">
                          <span className="text-base font-black text-white font-mono">
                            ${pkg.usd.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                /* Custom Cash Amount (Minimum $25) */
                <div className="p-4 rounded-xl bg-slate-950/80 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="font-semibold text-slate-300 text-xs">Enter Cash Deposit ($USD):</label>
                    <span className="text-[11px] text-amber-400 font-mono font-bold">
                      Minimum ${settings.minDepositUsd.toFixed(2)}
                    </span>
                  </div>

                  <div className="relative">
                    <DollarSign className="w-5 h-5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="number"
                      min={settings.minDepositUsd}
                      step="5"
                      value={customCashAmount}
                      onChange={(e) => setCustomCashAmount(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-700 rounded-xl pl-9 pr-4 py-2.5 text-base font-mono font-bold text-white focus:outline-none focus:border-amber-400"
                    />
                  </div>

                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/30 flex items-center justify-between text-xs">
                    <span className="text-slate-300">Coins You Will Receive:</span>
                    <span className="font-mono text-base font-bold text-amber-400">
                      {customYield.totalCoins.toLocaleString()} PokéCoins
                    </span>
                  </div>
                </div>
              )}

              {/* Payment Gateway Selector */}
              <div className="space-y-2 pt-1">
                <span className="font-semibold text-xs text-slate-300 block">Choose Payment Processor:</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => {
                      setPaymentProvider('stripe');
                      sound.playCardFlip();
                    }}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                      paymentProvider === 'stripe'
                        ? 'border-indigo-500 bg-indigo-500/15 shadow-sm'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <CreditCard className="w-5 h-5 text-indigo-400" />
                      <div>
                        <div className="font-bold text-xs text-white">Stripe Card Checkout</div>
                        <div className="text-[10px] text-slate-400">Visa, Mastercard, Amex</div>
                      </div>
                    </div>
                    {paymentProvider === 'stripe' && <CheckCircle2 className="w-4 h-4 text-indigo-400" />}
                  </button>

                  <button
                    onClick={() => {
                      setPaymentProvider('paypal');
                      sound.playCardFlip();
                    }}
                    className={`p-3 rounded-xl border text-left transition-all flex items-center justify-between ${
                      paymentProvider === 'paypal'
                        ? 'border-sky-500 bg-sky-500/15 shadow-sm'
                        : 'border-slate-800 bg-slate-950 text-slate-400 hover:text-white'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-5 h-5 rounded-full bg-sky-600/30 text-sky-400 flex items-center justify-center font-bold text-[10px]">
                        PP
                      </div>
                      <div>
                        <div className="font-bold text-xs text-white">PayPal Checkout</div>
                        <div className="text-[10px] text-slate-400">Instant Authorization</div>
                      </div>
                    </div>
                    {paymentProvider === 'paypal' && <CheckCircle2 className="w-4 h-4 text-sky-400" />}
                  </button>
                </div>
              </div>

              {/* Stripe Payment Form */}
              {paymentProvider === 'stripe' && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs py-1 px-2.5 rounded-lg bg-indigo-950/50 border border-indigo-500/30">
                    <div className="flex items-center gap-1.5 text-slate-300">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="font-semibold text-[11px]">Merchant Payout Target:</span>
                    </div>
                    <span className="font-mono text-[11px] text-emerald-300 font-bold truncate max-w-[200px]">
                      {gatewayConfig.isStripeConfigured
                        ? `${gatewayConfig.stripePublishableKey.slice(0, 11)}... (${gatewayConfig.stripeMode.toUpperCase()})`
                        : 'Stripe Direct Bank Account'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-300">Credit / Debit Card Details</span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={autofillVisa}
                        className="text-[10px] text-amber-400 hover:underline"
                      >
                        Autofill Visa
                      </button>
                      <span className="text-slate-600">·</span>
                      <button
                        type="button"
                        onClick={autofillMastercard}
                        className="text-[10px] text-amber-400 hover:underline"
                      >
                        Autofill MC
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Name on Card</label>
                    <input
                      type="text"
                      value={nameOnCard}
                      onChange={(e) => setNameOnCard(e.target.value)}
                      placeholder="Jane Doe"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-400"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-[11px] text-slate-400">Card Number</label>
                      <span className="text-[10px] font-mono font-bold text-indigo-400">
                        {detectedBrand !== 'Unknown' ? detectedBrand : 'Card'}
                      </span>
                    </div>
                    <div className="relative">
                      <input
                        type="text"
                        value={cardNumber}
                        onChange={handleCardNumberChange}
                        placeholder="4242 4242 4242 4242"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-3 pr-10 py-2 text-xs font-mono font-bold text-white focus:outline-none focus:border-indigo-400"
                      />
                      <CreditCard className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2" />
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Exp Date</label>
                      <input
                        type="text"
                        value={cardExpiry}
                        onChange={(e) => setCardExpiry(e.target.value)}
                        placeholder="MM/YY"
                        maxLength={5}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-white text-center focus:outline-none focus:border-indigo-400"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">CVV/CVC</label>
                      <input
                        type="password"
                        value={cardCvv}
                        onChange={(e) => setCardCvv(e.target.value)}
                        placeholder="888"
                        maxLength={4}
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-white text-center focus:outline-none focus:border-indigo-400"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] text-slate-400 block mb-1">Billing ZIP</label>
                      <input
                        type="text"
                        value={billingZip}
                        onChange={(e) => setBillingZip(e.target.value)}
                        placeholder="90210"
                        className="w-full bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-2 text-xs font-mono text-white text-center focus:outline-none focus:border-indigo-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* PayPal Payment Form */}
              {paymentProvider === 'paypal' && (
                <div className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                  <div className="flex items-center justify-between text-xs py-1 px-2.5 rounded-lg bg-sky-950/50 border border-sky-500/30">
                    <div className="flex items-center gap-1.5 text-slate-300">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="font-semibold text-[11px]">PayPal Receiving Account:</span>
                    </div>
                    <span className="font-mono text-[11px] text-emerald-300 font-bold truncate max-w-[200px]">
                      {gatewayConfig.isPayPalConfigured
                        ? gatewayConfig.paypalMerchantEmail
                        : 'PayPal Balance Direct'}
                    </span>
                  </div>

                  <div className="text-xs font-semibold text-slate-300">PayPal Express Checkout</div>
                  <p className="text-xs text-slate-400">
                    Authorize payment securely via PayPal. Your deposit is processed and converted immediately to PokéCoins.
                  </p>
                  <div>
                    <label className="text-[11px] text-slate-400 block mb-1">Payer PayPal Email</label>
                    <input
                      type="email"
                      value={paypalEmail}
                      onChange={(e) => setPaypalEmail(e.target.value)}
                      placeholder="paypal.user@example.com"
                      className="w-full bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-400"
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
                onClick={handleProcessPayment}
                disabled={isProcessing}
                className="w-full py-3 px-4 rounded-xl font-bold text-sm bg-gradient-to-r from-amber-500 via-amber-400 to-amber-500 hover:from-amber-400 hover:to-amber-300 text-slate-950 shadow-lg shadow-amber-950/40 transition-transform active:scale-95 flex items-center justify-center gap-2 mt-2"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {isProcessing
                    ? 'Authorizing Payment Gateway...'
                    : `Pay $${effectiveUsd.toFixed(2)} USD (Receive ${effectiveCoins.toLocaleString()} Coins)`}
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

      <StripeInvoiceModal
        invoice={completedInvoice}
        isOpen={showInvoiceModal}
        onClose={() => setShowInvoiceModal(false)}
      />
    </div>
  );
};
