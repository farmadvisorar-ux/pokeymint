export interface RegisteredUser {
  id: string;
  email: string;
  username: string;
  role: string;
  createdAt: number;
}

export interface VercelRequest {
  method?: string;
  body?: any;
  headers?: Record<string, string | string[] | undefined>;
}

export interface VercelResponse {
  status: (code: number) => VercelResponse;
  json: (data: any) => void;
  setHeader: (name: string, value: string) => void;
  end: () => void;
}

// In-memory serverless cache
const globalUsers: RegisteredUser[] = [
  {
    id: 'ADM-001',
    email: 'admin@pokeymint.com',
    username: 'PlatformAdmin',
    role: 'admin',
    createdAt: 1704067200000,
  },
];

export async function getRegisteredUsers(): Promise<RegisteredUser[]> {
  // If Upstash Redis / Vercel KV is configured via environment variables
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    try {
      const res = await fetch(`${process.env.KV_REST_API_URL}/get/pokemint_registered_users`, {
        headers: {
          Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.result) {
          const parsed = JSON.parse(data.result);
          if (Array.isArray(parsed)) return parsed;
        }
      }
    } catch (err) {
      console.error('KV fetch error:', err);
    }
  }
  return globalUsers;
}

export async function addRegisteredUser(user: RegisteredUser): Promise<RegisteredUser[]> {
  const existing = await getRegisteredUsers();
  const cleanEmail = user.email.toLowerCase().trim();
  const found = existing.find((u) => u.email.toLowerCase() === cleanEmail || u.id === user.id);
  
  if (!found) {
    existing.push(user);
    if (!globalUsers.some((u) => u.id === user.id)) {
      globalUsers.push(user);
    }
  }

  // If KV is configured, persist back to KV
  if (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN) {
    try {
      await fetch(`${process.env.KV_REST_API_URL}/set/pokemint_registered_users`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.KV_REST_API_TOKEN}`,
        },
        body: JSON.stringify(JSON.stringify(existing)),
      });
    } catch (err) {
      console.error('KV persist error:', err);
    }
  }

  return existing;
}
