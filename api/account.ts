import {
  VercelRequest,
  VercelResponse,
  setCorsHeaders,
  verifyUserToken,
  getUserById,
  getUserByEmail,
  saveUserRecord,
  updateUserEmailIndex,
  verifyPassword,
  hashPassword,
  signUserToken,
  appendLedgerEntry,
  getEmailState,
  saveEmailState,
} from './_db.js';
import { sendAccountSecurityEmail } from './_email.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ success: false, error: 'Method not allowed. Use POST.' });
  }

  try {
    const authHeader = String(req.headers?.authorization || '');
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    const session = verifyUserToken(bearerToken);

    if (!session) {
      return res.status(401).json({
        success: false,
        error: 'Session expired or unauthorized. Please log in again.',
      });
    }

    const user = (await getUserById(session.userId)) || (await getUserByEmail(session.email));
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'Trainer account not found in cloud database.',
      });
    }

    const { action, currentPassword, newEmail, newPassword, username } = req.body || {};

    // =========================================================================
    // 1. CHANGE REGISTERED EMAIL ADDRESS
    // =========================================================================
    if (action === 'change_email') {
      const cleanNewEmail = String(newEmail || '').trim().toLowerCase();
      if (!cleanNewEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanNewEmail)) {
        return res.status(400).json({
          success: false,
          error: 'Please enter a valid new email address.',
        });
      }

      if (!verifyPassword(String(currentPassword || ''), user.passwordHash)) {
        return res.status(401).json({
          success: false,
          error: 'Current password is incorrect.',
        });
      }

      const oldEmail = user.profile.email.toLowerCase();
      if (cleanNewEmail === oldEmail) {
        return res.status(400).json({
          success: false,
          error: 'New email address is the same as your current email.',
        });
      }

      const conflict = await getUserByEmail(cleanNewEmail);
      if (conflict && conflict.profile.id !== user.profile.id) {
        return res.status(409).json({
          success: false,
          error: 'That email address is already registered to another trainer.',
        });
      }

      user.profile.email = cleanNewEmail;
      await updateUserEmailIndex(oldEmail, cleanNewEmail, user.profile.id);
      await saveUserRecord(user);

      await appendLedgerEntry({
        userId: user.profile.id,
        username: user.profile.username,
        type: 'admin_grant',
        amountCoins: 0,
        gateway: 'internal',
        details: `Account email updated from ${oldEmail} to ${cleanNewEmail}.`,
        status: 'completed',
      });

      // Notify both old and new email addresses (awaited so serverless never drops delivery)
      await Promise.allSettled([
        sendAccountSecurityEmail({
          to: cleanNewEmail,
          username: user.profile.username,
          eventTitle: 'Account Email Updated',
          eventDetail: `Your PokéMint login email has been updated to ${cleanNewEmail}.`,
        }),
        sendAccountSecurityEmail({
          to: oldEmail,
          username: user.profile.username,
          eventTitle: 'Account Email Changed',
          eventDetail: `Your PokéMint login email was changed from ${oldEmail} to ${cleanNewEmail}.`,
        }),
      ]);

      const freshToken = signUserToken(user.profile.id, cleanNewEmail);

      return res.status(200).json({
        success: true,
        message: `Email address updated to ${cleanNewEmail}!`,
        profile: user.profile,
        token: freshToken,
      });
    }

    // =========================================================================
    // 2. CHANGE PASSWORD (AUTHENTICATED)
    // =========================================================================
    if (action === 'change_password') {
      const cleanNewPassword = String(newPassword || '');
      if (cleanNewPassword.length < 6) {
        return res.status(400).json({
          success: false,
          error: 'New password must be at least 6 characters long.',
        });
      }

      if (!verifyPassword(String(currentPassword || ''), user.passwordHash)) {
        return res.status(401).json({
          success: false,
          error: 'Current password is incorrect.',
        });
      }

      user.passwordHash = hashPassword(cleanNewPassword);
      await saveUserRecord(user);

      await appendLedgerEntry({
        userId: user.profile.id,
        username: user.profile.username,
        type: 'admin_grant',
        amountCoins: 0,
        gateway: 'internal',
        details: `Trainer updated account password (${user.profile.email}).`,
        status: 'completed',
      });

      try {
        await sendAccountSecurityEmail({
          to: user.profile.email,
          username: user.profile.username,
          eventTitle: 'Password Updated',
          eventDetail: 'Your PokéMint account password was updated from your profile security panel.',
        });
      } catch (mailErr) {
        console.warn('Password update email error:', mailErr);
      }

      return res.status(200).json({
        success: true,
        message: 'Your password has been updated!',
      });
    }

    // =========================================================================
    // 3. UPDATE TRAINER USERNAME
    // =========================================================================
    if (action === 'update_username') {
      const cleanName = String(username || '').trim();
      if (cleanName.length < 2 || cleanName.length > 28) {
        return res.status(400).json({
          success: false,
          error: 'Trainer username must be between 2 and 28 characters.',
        });
      }

      user.profile.username = cleanName;
      user.profile.avatarSeed = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'trainer';
      await saveUserRecord(user);

      return res.status(200).json({
        success: true,
        message: `Trainer username updated to ${cleanName}!`,
        profile: user.profile,
      });
    }

    // =========================================================================
    // 4. GET / SET MARKETING & FOLLOW-UP EMAIL PREFERENCES
    // =========================================================================
    if (action === 'get_email_prefs') {
      const state = await getEmailState(user.profile.id);
      return res.status(200).json({
        success: true,
        subscribed: !state.unsubscribed,
        unsubscribedAt: state.unsubscribedAt || null,
        newslettersSent: state.newslettersSent || 0,
      });
    }

    if (action === 'set_email_prefs') {
      const wantSubscribed = Boolean(req.body?.subscribed);
      const state = await getEmailState(user.profile.id);
      state.unsubscribed = !wantSubscribed;
      if (wantSubscribed) {
        delete state.unsubscribedAt;
      } else {
        state.unsubscribedAt = Date.now();
      }
      await saveEmailState(state);
      return res.status(200).json({
        success: true,
        subscribed: !state.unsubscribed,
        message: wantSubscribed
          ? 'Subscribed to PokéMint Tuesday & Friday Vault drops and follow-ups!'
          : 'Unsubscribed from promotional drops. Security & password-reset emails remain active.',
      });
    }

    return res.status(400).json({
      success: false,
      error: `Unknown account action: ${action}`,
    });
  } catch (err: any) {
    console.error('Account API error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal server error while updating account.',
      details: err?.message,
    });
  }
}
