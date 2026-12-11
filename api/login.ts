import {
  VercelRequest,
  VercelResponse,
  setCorsHeaders,
  getUserByEmail,
  verifyPassword,
  signUserToken,
} from './_db.js';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  try {
    const { email, password } = req.body || {};
    const cleanEmail = String(email || '').trim().toLowerCase();

    if (!cleanEmail || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required.',
      });
    }

    const user = await getUserByEmail(cleanEmail);
    if (!user) {
      return res.status(404).json({
        success: false,
        error: 'No account found with this email. Please sign up.',
      });
    }

    if (!verifyPassword(String(password), user.passwordHash)) {
      return res.status(401).json({
        success: false,
        error: 'Incorrect password. Please try again.',
      });
    }

    const token = signUserToken(user.profile.id, user.profile.email);

    return res.status(200).json({
      success: true,
      profile: user.profile,
      wallet: user.wallet,
      vault: Array.isArray(user.vault) ? user.vault : [],
      token,
    });
  } catch (err: any) {
    console.error('Login handler error:', err);
    return res.status(500).json({
      success: false,
      error: 'Internal server error during login.',
      details: err?.message,
    });
  }
}
