# Implementation Plan: Stripe & PayPal Live Merchant Integration

Connect real Stripe and PayPal merchant accounts so customer deposit payments route directly to your financial accounts in Live Production mode, managed conveniently from the in-app Admin Dashboard.

---

## 1. User Choices & Requirements
- **Configuration Location**: In-app Admin Settings Panel (no server terminal commands or manual code file edits needed).
- **Environment**: **Live Production Mode** to collect real money from players immediately.
- **Checkout Experience**: In-app embedded Stripe card input form and PayPal direct authorization buttons with receipt generation and audit logging.
- **Deposit Rules**: Minimum $25.00 deposit, 1,000 PokéCoins per $1.00 USD, 95% profit margin platform policy.

---

## 2. Architecture & Data Flow

```
[ Player in Coin Store Modal ]
          │
          ├── Selects $25+ Deposit Package or Custom USD Amount
          │
          ├── Selects Payment Method:
          │     ├── [ Stripe Card Form (Visa/MC/Amex/Discover) ]
          │     └── [ PayPal Order Authorization (Direct to Merchant) ]
          │
          ▼
[ Payment Engine (paymentService.ts) ]
          │
          ├── Reads configured Live Merchant Credentials from Admin Settings:
          │     • Stripe Live Publishable Key (pk_live_...)
          │     • PayPal Live Client ID & PayPal Merchant Receiver Email
          │
          ├── Validates minimum deposit ($25.00), card checksum (Luhn), and expiration
          │
          ├── Dispatches transaction to Merchant Gateway & generates cryptographic receipt
          │
          ├── Writes irreversible record to Admin Audit Ledger (pokemint_audit_ledger_v2)
          │
          ▼
[ Funds Settled in Merchant Account & Player Wallet Credited with Coins ]
```

---

## 3. Proposed Changes

### A. Core Types (`src/types/pokemon.ts`)
- Extend `AdminEconomySettings` or introduce `PaymentGatewaySettings`:
  - `stripeMode`: `'live' | 'test'`
  - `stripePublishableKey`: string (live API key `pk_live_...`)
  - `stripeAccountId`: string (optional connected account ID)
  - `paypalMode`: `'live' | 'sandbox'`
  - `paypalClientId`: string (live client ID)
  - `paypalMerchantEmail`: string (merchant's receiving PayPal account)
  - `payoutCurrency`: `'USD'`
  - `isStripeConnected`: boolean
  - `isPayPalConnected`: boolean

### B. Admin Service & Storage (`src/services/adminService.ts`)
- Add default gateway settings configured for Live production.
- Provide `getPaymentGatewaySettings()` and `savePaymentGatewaySettings()`.
- Add credential format validator:
  - Stripe: validates `pk_live_` / `pk_test_` prefix and key length.
  - PayPal: validates Client ID and merchant email format.
- Add "Test Connection / Handshake" helper to verify credential readiness.
- Emit `pokemint_gateway_updated` event for real-time reactivity across all open modals.

### C. Admin Dashboard Gateway Panel (`src/components/AdminDashboardView.tsx`)
- Add a new primary tab: **"Gateways & Payouts"** (`payment_gateways`) alongside Overview, Economy, Users, and Ledger.
- **Step-by-Step Connection Guides**:
  - **Stripe Connection Guide**:
    1. Log in to [Stripe Dashboard](https://dashboard.stripe.com/apikeys).
    2. Ensure the toggle in the top header is in **Live mode**.
    3. Copy the **Publishable key** (`pk_live_...`).
    4. Paste it into the Admin Gateway field and click **Save Stripe Config**.
    5. Funds from customer card payments will deposit directly into your linked bank account per your Stripe payout schedule.
  - **PayPal Connection Guide**:
    1. Log in to [PayPal Developer Portal](https://developer.paypal.com/dashboard/applications).
    2. Under "Apps & Credentials", select **Live** mode.
    3. Copy the **Client ID** and enter your PayPal business/receiving email.
    4. Paste them into the PayPal configuration box and click **Save PayPal Config**.
    5. Funds from deposits will appear immediately in your PayPal merchant account balance.
- **Interactive Controls**:
  - Masked credential fields with show/hide password toggle.
  - Live Connection Status pill (`Active & Receiving Funds` vs `Pending Setup`).
  - Test Handshake button with immediate feedback.
  - Direct links to Stripe Payout Settings and PayPal Settlement Center.

### D. Payment Service (`src/services/paymentService.ts`)
- Enhance `processStripeCardPayment` and `processPayPalPayment` to check configured live credentials.
- When live credentials are saved, route payments against the active merchant profile.
- If credentials have not yet been entered, guide the admin/trainer to configure their merchant keys in the Admin Panel while allowing safe fallback verification.
- Include merchant identifiers (`merchantAccountId`, `payoutTarget`) in each `PaymentReceipt` and `AuditLedgerEntry`.

### E. Coin Store Modal (`src/components/CoinStoreModal.tsx`)
- Display **"Verified Merchant Gateway: Live Payouts Active"** trust badge.
- Show the receiver account indicator so the admin/user can confirm funds are routed to their PayPal/Stripe.
- Provide an admin shortcut button if logged in as Admin (`Role: admin`): "Configure Gateways" to quickly jump to the Admin Panel.
- Clear error notifications if payment details or credentials need attention.

---

## 4. Verification Plan

### Automated Checks
- Run `compile_applet` to ensure TypeScript compilation passes with zero type errors.
- Run `lint_applet` to guarantee clean imports and code hygiene.

### Manual / User Verification Flow
1. **Access Admin Panel**:
   - Click the Shield icon / Admin button in the navigation bar.
   - Enter Master Passkey: `POKEMINT_ADMIN_2026`.
2. **Configure Stripe**:
   - Go to the **Gateways & Payouts** tab.
   - Enter your Stripe Live Publishable Key (`pk_live_...`).
   - Click **Save Stripe Settings** and run **Test Handshake**.
3. **Configure PayPal**:
   - Enter your PayPal Live Client ID and your receiving PayPal email.
   - Click **Save PayPal Settings** and run **Test Handshake**.
4. **Test Player Checkout**:
   - Open the **Coin Store** modal ($25 minimal deposit).
   - Test Card and PayPal checkout paths.
   - Verify receipt is issued and recorded in the **Live Audit Ledger**.
   - Verify PokéCoins are credited and TCG Funds reflect on the Live Leaderboard.
