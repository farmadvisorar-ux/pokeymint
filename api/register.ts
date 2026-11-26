import { addRegisteredUser, RegisteredUser, VercelRequest, VercelResponse } from './_db';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed. Use POST.' });
  }

  try {
    const { id, email, username, role, createdAt } = req.body || {};

    if (!email || !id) {
      return res.status(400).json({ error: 'Missing required fields: id and email.' });
    }

    const newUser: RegisteredUser = {
      id: String(id),
      email: String(email).trim().toLowerCase(),
      username: username ? String(username).trim() : String(email).split('@')[0],
      role: role ? String(role) : 'trainer',
      createdAt: createdAt ? Number(createdAt) : Date.now(),
    };

    const updatedList = await addRegisteredUser(newUser);

    return res.status(200).json({
      success: true,
      message: 'User registered and counted successfully.',
      user: newUser,
      totalCount: updatedList.length,
    });
  } catch (err: any) {
    console.error('Registration handler error:', err);
    return res.status(500).json({ error: 'Internal server error', details: err?.message });
  }
}
