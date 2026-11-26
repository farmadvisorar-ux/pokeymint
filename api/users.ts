import { getRegisteredUsers, VercelRequest, VercelResponse } from './_db';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed. Use GET.' });
  }

  try {
    const users = await getRegisteredUsers();
    return res.status(200).json({
      success: true,
      totalCount: users.length,
      users,
    });
  } catch (err: any) {
    console.error('Users handler error:', err);
    return res.status(500).json({ error: 'Internal server error', details: err?.message });
  }
}
