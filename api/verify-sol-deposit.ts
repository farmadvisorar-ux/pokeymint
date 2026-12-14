import {
  VercelRequest,
  VercelResponse,
  setCorsHeaders,
  getPlatformSettings,
  getUserById,
  getUserByEmail,
  saveUserRecord,
  isTxSignatureUsed,
  claimTxSignatureAtomically,
  appendLedgerEntry,
  calculateServerDepositCoins,
  getEmailState,
  saveEmailState,
} from './_db.js';
import {
  extractSolanaSignature,
  fetchLiveSolPriceUsd,
  verifySolanaDepositOnChain,
} from './_solana.js';
import { sendTransactionalEmail } from './_email.js';
import { depositReceiptEmail } from './_emailTemplates.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  try {
    const { signature: rawSig, userId, userEmail, username, expectedUsd } = req.body || {};

    if (!rawSig) {
      return res.status(400).json({
        success: false,
        error: 'A real Solana transaction signature is required to verify your SOL deposit.',
      });
    }

    const cleanSig = extractSolanaSignature(String(rawSig));
    if (!cleanSig) {
      return res.status(400).json({
        success: false,
        error:
          'Invalid Solana transaction signature format. Paste the transaction signature or Solscan link from your wallet.',
      });
    }

    // 1. Check anti-replay lock before making RPC calls
    if (await isTxSignatureUsed(cleanSig)) {
      return res.status(409).json({
        success: false,
        error: 'This Solana transaction signature has already been verified and credited.',
      });
    }

    // 2. Locate user in cloud DB
    let user = userId ? await getUserById(String(userId)) : null;
    if (!user && userEmail) {
      user = await getUserByEmail(String(userEmail));
    }
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'User account not found. Please log out and log back in before depositing.',
      });
    }

    // 3. Load platform settings & live SOL price
    const [settings, solPriceUsd] = await Promise.all([
      getPlatformSettings(),
      fetchLiveSolPriceUsd(),
    ]);

    // 4. Verify actual on-chain Solana Mainnet transaction & net lamports received by treasury
    const onChain = await verifySolanaDepositOnChain(cleanSig, settings.solTreasuryAddress);
    if (!onChain.verified || !onChain.solAmount || !onChain.netLamports) {
      return res.status(400).json({
        success: false,
        error: onChain.error || 'Could not verify SOL transfer on Solana Mainnet.',
      });
    }

    // 5. Calculate verified USD valuation (with 3% market-slippage tolerance for chosen bundle)
    const rawUsdValue = Number((onChain.solAmount * solPriceUsd).toFixed(2));
    const minFloorWithSlippage = settings.minDepositUsd * 0.97;

    if (rawUsdValue < minFloorWithSlippage) {
      return res.status(400).json({
        success: false,
        error: `Deposit too small: detected ${onChain.solAmount} SOL (~$${rawUsdValue.toFixed(2)} USD), which is below the $${settings.minDepositUsd.toFixed(2)} USD minimum deposit.`,
      });
    }

    let effectiveUsd = rawUsdValue;
    const targetBundleUsd = Number(expectedUsd) || 0;
    if (
      targetBundleUsd >= settings.minDepositUsd &&
      rawUsdValue >= targetBundleUsd * 0.975 &&
      rawUsdValue <= targetBundleUsd * 1.03
    ) {
      // Honor exact selected bundle tier when sent SOL matches within 2.5% quote slippage
      effectiveUsd = targetBundleUsd;
    }

    const { bonusCoins, totalCoins } = calculateServerDepositCoins(
      effectiveUsd,
      settings.coinsPerDollar
    );

    // 6. Atomically lock signature so concurrent requests can never double-credit
    const locked = await claimTxSignatureAtomically({
      signature: cleanSig,
      userId: user.profile.id,
      username: user.profile.username,
      userEmail: user.profile.email,
      lamports: onChain.netLamports,
      solAmount: onChain.solAmount,
      usdValue: effectiveUsd,
      coinsCredited: totalCoins,
      claimedAt: Date.now(),
    });

    if (!locked) {
      return res.status(409).json({
        success: false,
        error: 'This Solana transaction signature was already claimed.',
      });
    }

    // 7. Credit user's cloud wallet authoritatively
    user.wallet.coins = (user.wallet.coins || 0) + totalCoins;
    user.wallet.totalDepositedUsd = Number(
      ((user.wallet.totalDepositedUsd || 0) + effectiveUsd).toFixed(2)
    );
    await saveUserRecord(user);

    // 8. Record verified on-chain deposit in central Audit Ledger
    const treasuryShort = `${settings.solTreasuryAddress.slice(0, 8)}...${settings.solTreasuryAddress.slice(-6)}`;
    const merchantTarget = `Solana Treasury (${treasuryShort})`;

    await appendLedgerEntry({
      userId: user.profile.id,
      username: username || user.profile.username,
      type: 'deposit',
      amountUsd: effectiveUsd,
      amountCoins: totalCoins,
      gateway: 'crypto',
      paymentReference: cleanSig,
      merchantTarget,
      details: `Verified SOL Deposit: ${onChain.solAmount} SOL ($${effectiveUsd.toFixed(2)} USD @ $${solPriceUsd.toFixed(2)}/SOL) from ${onChain.senderAddress?.slice(0, 6)}... -> ${treasuryShort}. Credited +${totalCoins.toLocaleString()} PokéCoins.`,
      status: 'completed',
    });

    const receipt = {
      id: `RCPT-SOL-${Date.now()}`,
      paymentMethod: 'crypto' as const,
      gatewayTransactionId: cleanSig,
      amountUsd: effectiveUsd,
      coinsCredited: totalCoins,
      bonusCoins,
      timestamp: Date.now(),
      userEmail: user.profile.email,
      username: user.profile.username,
      merchantTarget,
      cryptoSymbol: 'SOL' as const,
      cryptoAmount: onChain.solAmount.toFixed(4),
      cryptoRateUsd: solPriceUsd,
      cryptoNetwork: 'Solana Mainnet-Beta',
      depositAddress: settings.solTreasuryAddress,
      txHash: cleanSig,
      explorerUrl: `https://solscan.io/tx/${cleanSig}`,
    };

    // 9. Send verified SOL deposit receipt email (awaited safely so never dropped by serverless exit)
    let receiptEmailSent = false;
    try {
      const siteUrl = (process.env.PUBLIC_SITE_URL || 'https://pokeymint.com').replace(/\/$/, '');
      const content = depositReceiptEmail(
        {
          username: user.profile.username,
          email: user.profile.email,
          coins: user.wallet.coins,
          packsOpened: user.wallet.packsOpened || 0,
          vaultCardCount: Array.isArray(user.vault) ? user.vault.length : user.vaultCardCount || 0,
          totalDepositedUsd: user.wallet.totalDepositedUsd || 0,
          hasClaimedFreePack: Boolean(user.profile.hasClaimedFreePack),
        },
        { siteUrl, solPriceUsd },
        {
          solAmount: onChain.solAmount,
          usd: effectiveUsd,
          coins: totalCoins,
          bonusCoins,
          signature: cleanSig,
          solPriceUsd,
        }
      );
      const mailRes = await sendTransactionalEmail({
        to: user.profile.email,
        subject: content.subject,
        html: content.html,
        text: content.text,
        tags: [{ name: 'category', value: 'deposit_receipt' }],
      });
      receiptEmailSent = mailRes.delivered;
      if (mailRes.delivered) {
        const emailState = await getEmailState(user.profile.id);
        emailState.sent.last_deposit_receipt = Date.now();
        await saveEmailState(emailState);
      }
    } catch (mailErr) {
      console.warn('Deposit receipt email skipped:', mailErr);
    }

    return res.status(200).json({
      success: true,
      receipt,
      wallet: user.wallet,
      solAmount: onChain.solAmount,
      usdCredited: effectiveUsd,
      coinsCredited: totalCoins,
      receiptEmailSent,
    });
  } catch (err: any) {
    console.error('verify-sol-deposit error:', err);
    return res.status(500).json({
      success: false,
      error: 'Server error while verifying Solana transaction.',
      details: err?.message,
    });
  }
}
