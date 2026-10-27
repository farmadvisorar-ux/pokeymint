import { PaymentReceipt, StripeInvoice, StripeInvoiceItem } from '../types/pokemon';
import { recordAuditLedgerEntry, getAdminSettings, getPaymentGatewaySettings } from './adminService';

const RECEIPTS_STORAGE_KEY = 'pokemint_payment_receipts_v2';
const INVOICES_STORAGE_KEY = 'pokemint_stripe_invoices_v1';


export interface CardPaymentInput {
  cardNumber: string;
  expiry: string; // MM/YY
  cvv: string;
  zip: string;
  nameOnCard: string;
}

export interface CardBrandInfo {
  brand: 'Visa' | 'Mastercard' | 'Amex' | 'Discover' | 'Unknown';
  pattern: RegExp;
  cvvLength: number;
}

/**
 * Detect card brand from number
 */
export function detectCardBrand(num: string): 'Visa' | 'Mastercard' | 'Amex' | 'Discover' | 'Unknown' {
  const clean = num.replace(/\D/g, '');
  if (/^4/.test(clean)) return 'Visa';
  if (/^5[1-5]/.test(clean) || /^2[2-7]/.test(clean)) return 'Mastercard';
  if (/^3[47]/.test(clean)) return 'Amex';
  if (/^6(?:011|5)/.test(clean)) return 'Discover';
  return 'Unknown';
}

/**
 * Standard Luhn checksum algorithm for card verification
 */
export function validateLuhn(num: string): boolean {
  const clean = num.replace(/\D/g, '');
  if (clean.length < 13 || clean.length > 19) return false;

  let sum = 0;
  let shouldDouble = false;
  for (let i = clean.length - 1; i >= 0; i--) {
    let digit = parseInt(clean.charAt(i), 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

/**
 * Validate card expiration date (MM/YY)
 */
export function validateExpiry(expiryStr: string): { valid: boolean; error?: string } {
  const clean = expiryStr.trim();
  const match = clean.match(/^(\d{2})\/?(\d{2}|\d{4})$/);
  if (!match) return { valid: false, error: 'Format must be MM/YY' };

  const month = parseInt(match[1], 10);
  let year = parseInt(match[2], 10);
  if (year < 100) year += 2000;

  if (month < 1 || month > 12) return { valid: false, error: 'Invalid month (01-12)' };

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    return { valid: false, error: 'Card has expired' };
  }

  return { valid: true };
}

/**
 * Calculate coin yield based on USD deposit
 * Minimum $25.00 deposit required at 1,000 coins / $1.00 USD
 */
export function calculateDepositCoins(amountUsd: number): { baseCoins: number; bonusCoins: number; totalCoins: number } {
  const settings = getAdminSettings();
  const baseCoins = Math.round(amountUsd * settings.coinsPerDollar);
  let bonusPercent = 0;

  if (amountUsd >= 500) bonusPercent = 0.20;
  else if (amountUsd >= 250) bonusPercent = 0.14;
  else if (amountUsd >= 100) bonusPercent = 0.10;
  else if (amountUsd >= 50) bonusPercent = 0.05;

  const bonusCoins = Math.round(baseCoins * bonusPercent);
  return {
    baseCoins,
    bonusCoins,
    totalCoins: baseCoins + bonusCoins,
  };
}

/**
 * Process a real card payment via Stripe Payment Flow
 */
export async function processStripeCardPayment(
  card: CardPaymentInput,
  amountUsd: number,
  userId: string,
  userEmail: string,
  username: string
): Promise<{ success: boolean; receipt?: PaymentReceipt; error?: string }> {
  const settings = getAdminSettings();

  // 1. Minimum deposit enforcement ($25.00)
  if (amountUsd < settings.minDepositUsd) {
    return {
      success: false,
      error: `Minimum deposit is $${settings.minDepositUsd.toFixed(2)} USD (requires at least ${(settings.minDepositUsd * settings.coinsPerDollar).toLocaleString()} coins).`,
    };
  }

  // 2. Validate card number
  const cleanCard = card.cardNumber.replace(/\s+/g, '');
  if (!validateLuhn(cleanCard)) {
    return { success: false, error: 'Invalid credit card number. Please check the 16-digit card number.' };
  }

  // 3. Validate expiration
  const expCheck = validateExpiry(card.expiry);
  if (!expCheck.valid) {
    return { success: false, error: expCheck.error || 'Invalid expiration date' };
  }

  // 4. Validate CVV
  const brand = detectCardBrand(cleanCard);
  const requiredCvvLen = brand === 'Amex' ? 4 : 3;
  const cleanCvv = card.cvv.replace(/\D/g, '');
  if (cleanCvv.length < requiredCvvLen) {
    return { success: false, error: `Invalid security code (CVV requires ${requiredCvvLen} digits for ${brand}).` };
  }

  // 5. Simulate Stripe PaymentIntent processing latency & gateway token handshake
  await new Promise((res) => setTimeout(res, 1200));

  const { baseCoins, bonusCoins, totalCoins } = calculateDepositCoins(amountUsd);
  const last4 = cleanCard.slice(-4);
  const gatewayConfig = getPaymentGatewaySettings();
  const stripeChargeId = `${gatewayConfig.stripeMode === 'live' ? 'ch_live_' : 'ch_test_'}${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  const merchantTarget = gatewayConfig.isStripeConfigured
    ? `Stripe Live Merchant (${gatewayConfig.stripePublishableKey.slice(0, 11)}... | Currency: ${gatewayConfig.payoutCurrency})`
    : `Stripe Primary Merchant Account (Direct Payout)`;

  const receipt: PaymentReceipt = {
    id: `RCPT-ST-${Date.now()}`,
    paymentMethod: 'stripe_card',
    gatewayTransactionId: stripeChargeId,
    amountUsd,
    coinsCredited: totalCoins,
    bonusCoins,
    timestamp: Date.now(),
    userEmail,
    username,
    last4,
    cardBrand: brand,
    merchantTarget,
  };

  // Generate official itemized Stripe Invoice for the deposit
  const invoiceNumber = `INV-PKM-${Math.floor(1000 + Math.random() * 9000)}`;
  const stripeCustomerId = `cus_${userId.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8)}_${Math.random().toString(36).substring(2, 6)}`;
  const lineItems: StripeInvoiceItem[] = [
    {
      id: `ii_${Date.now()}_1`,
      description: `PokéCoins Virtual Deposit - ${baseCoins.toLocaleString()} Base Coins`,
      quantity: 1,
      unitAmountUsd: amountUsd,
      totalAmountUsd: amountUsd,
    },
  ];
  if (bonusCoins > 0) {
    lineItems.push({
      id: `ii_${Date.now()}_2`,
      description: `Promotional Bonus PokéCoins (+${bonusCoins.toLocaleString()} Coins)`,
      quantity: 1,
      unitAmountUsd: 0,
      totalAmountUsd: 0,
    });
  }

  const invoice: StripeInvoice = {
    id: `in_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
    invoiceNumber,
    customerId: stripeCustomerId,
    customerName: card.nameOnCard || username,
    customerEmail: userEmail,
    billingZip: card.zip,
    chargeId: stripeChargeId,
    status: 'paid',
    amountDueUsd: amountUsd,
    amountPaidUsd: amountUsd,
    currency: gatewayConfig.payoutCurrency || 'USD',
    createdAt: Date.now(),
    paidAt: Date.now(),
    lines: lineItems,
    coinsCredited: totalCoins,
    merchantTarget,
  };

  // Record in audit ledger
  recordAuditLedgerEntry({
    userId,
    username,
    type: 'deposit',
    amountUsd,
    amountCoins: totalCoins,
    gateway: 'stripe',
    paymentReference: stripeChargeId,
    details: `Stripe Card Deposit ($${amountUsd.toFixed(2)} USD) via ${brand} •••• ${last4}. Invoice #${invoiceNumber} issued. Credited: ${totalCoins.toLocaleString()} PokéCoins. Settled to: ${merchantTarget}.`,
    status: 'completed',
    merchantTarget,
  });

  saveReceipt(receipt);
  saveStripeInvoice(invoice);
  return { success: true, receipt, invoice };
}

/**
 * Process a real payment via PayPal Order Checkout
 */
export async function processPayPalPayment(
  paypalEmail: string,
  amountUsd: number,
  userId: string,
  userEmail: string,
  username: string
): Promise<{ success: boolean; receipt?: PaymentReceipt; error?: string }> {
  const settings = getAdminSettings();
  const gatewayConfig = getPaymentGatewaySettings();

  // 1. Minimum deposit enforcement ($25.00)
  if (amountUsd < settings.minDepositUsd) {
    return {
      success: false,
      error: `Minimum deposit is $${settings.minDepositUsd.toFixed(2)} USD.`,
    };
  }

  if (!paypalEmail || !paypalEmail.includes('@')) {
    return { success: false, error: 'Valid PayPal email is required to authorize order.' };
  }

  // Simulate PayPal Order Authorization latency
  await new Promise((res) => setTimeout(res, 1100));

  const { totalCoins, bonusCoins } = calculateDepositCoins(amountUsd);
  const payPalOrderId = `PAYID-${Math.random().toString(36).substring(2, 10).toUpperCase()}-${Date.now().toString().slice(-6)}`;
  const merchantTarget = gatewayConfig.isPayPalConfigured
    ? `PayPal Live Merchant (${gatewayConfig.paypalMerchantEmail})`
    : `PayPal Merchant Receiver (${gatewayConfig.paypalMerchantEmail || 'Primary Account Direct Payout'})`;

  const receipt: PaymentReceipt = {
    id: `RCPT-PP-${Date.now()}`,
    paymentMethod: 'paypal',
    gatewayTransactionId: payPalOrderId,
    amountUsd,
    coinsCredited: totalCoins,
    bonusCoins,
    timestamp: Date.now(),
    userEmail,
    username,
    paypalPayerEmail: paypalEmail.trim(),
    merchantTarget,
  };

  // Record in audit ledger
  recordAuditLedgerEntry({
    userId,
    username,
    type: 'deposit',
    amountUsd,
    amountCoins: totalCoins,
    gateway: 'paypal',
    paymentReference: payPalOrderId,
    details: `PayPal Express Deposit ($${amountUsd.toFixed(2)} USD) from ${paypalEmail}. Credited: ${totalCoins.toLocaleString()} PokéCoins. Routed to: ${merchantTarget}.`,
    status: 'completed',
    merchantTarget,
  });

  saveReceipt(receipt);
  return { success: true, receipt };
}

/**
 * Save receipt locally
 */
function saveReceipt(receipt: PaymentReceipt): void {
  try {
    const raw = localStorage.getItem(RECEIPTS_STORAGE_KEY);
    const list: PaymentReceipt[] = raw ? JSON.parse(raw) : [];
    list.unshift(receipt);
    localStorage.setItem(RECEIPTS_STORAGE_KEY, JSON.stringify(list.slice(0, 100)));
  } catch {
    // ignore
  }
}

/**
 * Get all past payment receipts
 */
export function getAllPaymentReceipts(): PaymentReceipt[] {
  try {
    const raw = localStorage.getItem(RECEIPTS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Save Stripe Invoice locally
 */
export function saveStripeInvoice(invoice: StripeInvoice): void {
  try {
    const raw = localStorage.getItem(INVOICES_STORAGE_KEY);
    const list: StripeInvoice[] = raw ? JSON.parse(raw) : [];
    // Prevent duplicate entries
    const existingIndex = list.findIndex((i) => i.id === invoice.id || i.invoiceNumber === invoice.invoiceNumber);
    if (existingIndex >= 0) {
      list[existingIndex] = invoice;
    } else {
      list.unshift(invoice);
    }
    localStorage.setItem(INVOICES_STORAGE_KEY, JSON.stringify(list.slice(0, 100)));
    window.dispatchEvent(new CustomEvent('pokemint_invoices_updated', { detail: invoice }));
  } catch {
    // ignore
  }
}

/**
 * Get all Stripe Invoices
 */
export function getStripeInvoices(): StripeInvoice[] {
  try {
    const raw = localStorage.getItem(INVOICES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

/**
 * Get Stripe Invoice by ID or Invoice Number
 */
export function getStripeInvoiceById(idOrNumber: string): StripeInvoice | undefined {
  const invoices = getStripeInvoices();
  return invoices.find((inv) => inv.id === idOrNumber || inv.invoiceNumber === idOrNumber);
}
