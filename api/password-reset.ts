import crypto from 'node:crypto';
import {
  VercelRequest,
  VercelResponse,
  setCorsHeaders,
  getUserByEmail,
  getUserById,
  saveUserRecord,
  hashPassword,
  signUserToken,
  hashResetSecret,
  savePasswordResetToken,
  getPasswordResetToken,
  deletePasswordResetToken,
  appendLedgerEntry,
} from './_db.js';
import {
  getCanonicalSiteUrl,
  sendPasswordResetEmail,
  sendAccountSecurityEmail,
  getEmailProviderStatus,
} from './_email.js';

function safeTimingEqual(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, 'utf8');
    const bufB = Buffer.from(b, 'utf8');
    if (bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    const emailStatus = getEmailProviderStatus();
    return res.status(200).json({
      success: true,
      emailConfigured: emailStatus.configured,
      emailProvider: emailStatus.provider,
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed. Use POST.' });
  }

  try {
    const { action, email, code, token, newPassword } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanEmail || !cleanEmail.includes('@')) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid email address.',
      });
    }

    // =========================================================================
    // ACTION 1: REQUEST PASSWORD RESET (Generates 6-digit code + 1-click link)
    // =========================================================================
    if (action === 'request') {
      const user = await getUserByEmail(cleanEmail);
      const emailStatus = getEmailProviderStatus();

      // If no user exists, return neutral response to prevent account enumeration
      if (!user) {
        return res.status(200).json({
          success: true,
          emailSent: emailStatus.configured,
          emailConfigured: emailStatus.configured,
          message: emailStatus.configured
            ? 'If an account exists for that email, a 6-digit reset code and link have been sent to your inbox.'
            : 'If an account exists for that email, a recovery request has been queued. Automated inbox sending requires an email API key — or contact support@pokeymint.com for a 6-digit reset code.',
        });
      }

      const rawCode = String(crypto.randomInt(100000, 999999));
      const rawToken = crypto.randomBytes(24).toString('hex');
      const now = Date.now();
      const expiresAt = now + 15 * 60 * 1000; // 15 minutes

      await savePasswordResetToken({
        email: cleanEmail,
        userId: user.profile.id,
        username: user.profile.username,
        codeHash: hashResetSecret(rawCode),
        tokenHash: hashResetSecret(rawToken),
        createdAt: now,
        expiresAt,
        attempts: 0,
      });

      const originHeader = String(req.headers?.origin || '').trim();
      const originUrl =
        originHeader.startsWith('https://') || originHeader.startsWith('http://')
          ? getCanonicalSiteUrl(originHeader)
          : getCanonicalSiteUrl();

      const mailRes = await sendPasswordResetEmail({
        to: cleanEmail,
        username: user.profile.username,
        code: rawCode,
        token: rawToken,
        originUrl,
      });

      await appendLedgerEntry({
        userId: user.profile.id,
        username: user.profile.username,
        type: 'admin_grant',
        amountCoins: 0,
        gateway: 'internal',
        details: mailRes.delivered
          ? `Password reset email dispatched to ${cleanEmail} via ${mailRes.provider}.`
          : `Password reset requested for ${cleanEmail} (awaiting email provider or admin code delivery).`,
        status: 'completed',
      });

      return res.status(200).json({
        success: true,
        emailSent: mailRes.delivered,
        emailConfigured: emailStatus.configured,
        message: mailRes.delivered
          ? 'We sent a 6-digit reset code and 1-click reset link to your email! Check your inbox (and spam folder).'
          : emailStatus.configured
          ? 'We generated your reset request, but email delivery returned an error. Please retry shortly or contact support@pokeymint.com.'
          : 'Reset code created! Automated email delivery is not connected yet — enter a 6-digit recovery code from support@pokeymint.com or connect Resend in Vercel.',
      });
    }

    // =========================================================================
    // ACTION 2: CONFIRM PASSWORD RESET (Verify 6-digit code OR link token)
    // =========================================================================
    if (action === 'confirm') {
      const cleanPassword = String(newPassword || '');
      if (cleanPassword.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'New password must be at least 6 characters long.',
        });
      }

      const providedCode = String(code || '').replace(/\s+/g, '');
      const providedToken = String(token || '').trim();

      if (!providedCode && !providedToken) {
        return res.status(400).json({
          success: false,
          error: 'Please enter the 6-digit reset code or use your reset email link.',
        });
      }

      const resetRec = await getPasswordResetToken(cleanEmail);
      if (!resetRec) {
        return res.status(400).json({
          success: false,
          error: 'No active reset request found for this email. Please request a new code.',
        });
      }

      if (Date.now() > resetRec.expiresAt) {
        await deletePasswordResetToken(cleanEmail);
        return res.status(400).json({
          success: false,
          error: 'This reset code has expired (15-minute limit). Please request a new one.',
        });
      }

      if ((resetRec.attempts || 0) >= 5) {
        await deletePasswordResetToken(cleanEmail);
        return res.status(429).json({
          success: false,
          error: 'Too many incorrect attempts. Please request a fresh reset code.',
        });
      }

      const codeValid =
        providedCode.length > 0 &&
        safeTimingEqual(hashResetSecret(providedCode), resetRec.codeHash);
      const tokenValid =
        providedToken.length > 0 &&
        safeTimingEqual(hashResetSecret(providedToken), resetRec.tokenHash);

      if (!codeValid && !tokenValid) {
        await savePasswordResetToken({
          ...resetRec,
          attempts: (resetRec.attempts || 0) + 1,
        });
        return res.status(401).json({
          success: false,
          error: 'Invalid reset code or link. Please double-check and try again.',
        });
      }

      const user = (await getUserById(resetRec.userId)) || (await getUserByEmail(cleanEmail));
      if (!user) {
        await deletePasswordResetToken(cleanEmail);
        return res.status(404).json({
          success: false,
          error: 'Account no longer exists.',
        });
      }

      user.passwordHash = hashPassword(cleanPassword);
      await saveUserRecord(user);
      await deletePasswordResetToken(cleanEmail);

      await appendLedgerEntry({
        userId: user.profile.id,
        username: user.profile.username,
        type: 'admin_grant',
        amountCoins: 0,
        gateway: 'internal',
        details: `Password reset completed via verified recovery ${tokenValid ? 'link' : 'code'} for ${cleanEmail}.`,
        status: 'completed',
      });

      // Await security confirmation email so Vercel completes delivery before closing the lambda
      let securityEmailSent = false;
      try {
        const secRes = await sendAccountSecurityEmail({
          to: user.profile.email,
          username: user.profile.username,
          eventTitle: 'Your Password Was Reset',
          eventDetail:
            'Your PokéMint account password was successfully changed using a verified reset code.',
        });
        securityEmailSent = secRes.delivered;
      } catch (mailErr) {
        console.warn('Password reset confirmation email error:', mailErr);
      }

      const authToken = signUserToken(user.profile.id, user.profile.email);

      return res.status(200).json({
        success: true,
        message: 'Password updated! Signing you in now...',
        profile: user.profile,
        wallet: user.wallet,
        vault: Array.isArray(user.vault) ? user.vault : [],
        token: authToken,
        securityEmailSent,
      });
    }

    return res.status(400).json({
      success: false,
      error: 'Invalid action. Use "request" or "confirm".',
    });
  } catch (err: any) {
    console.error('Password reset handler error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal server error during password reset.',
      details: err?.message,
    });
  }
}
