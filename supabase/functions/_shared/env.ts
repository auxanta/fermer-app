// Спільні налаштування й виклики Supabase/Stripe для Edge Functions (Deno).
declare const Deno: { env: { get(k: string): string | undefined } };
export const env = (k: string, required = true): string => {
  const v = Deno.env.get(k);
  if (!v && required) throw new Error(`missing_env_${k}`);
  return v || '';
};

export const cors = (req: Request) => {
  const allowed = (env('ALLOWED_ORIGINS', false) || '*').split(',').map((s) => s.trim());
  const o = req.headers.get('origin') || '';
  const origin = allowed.includes('*') ? '*' : allowed.includes(o) ? o : allowed[0];
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-headers': 'authorization, content-type, apikey, x-client-info',
    'access-control-allow-methods': 'POST, OPTIONS',
    vary: 'origin',
  };
};

export const json = (req: Request, body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors(req), 'content-type': 'application/json' } });

/** Хто викликає: перевіряємо JWT у Supabase Auth. */
export async function authUser(req: Request): Promise<{ id: string; email: string } | null> {
  const auth = req.headers.get('authorization') || '';
  if (!auth.toLowerCase().startsWith('bearer ')) return null;
  const r = await fetch(`${env('SUPABASE_URL')}/auth/v1/user`, {
    headers: { authorization: auth, apikey: env('SUPABASE_ANON_KEY') },
  });
  if (!r.ok) return null;
  const u = await r.json();
  return u?.id ? { id: u.id, email: u.email } : null;
}

/** Запити до бази від імені service role (обходить RLS — лише на сервері!). */
export async function db(path: string, init: RequestInit = {}) {
  const r = await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: env('SUPABASE_SERVICE_ROLE_KEY'),
      authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`,
      'content-type': 'application/json',
      prefer: 'return=representation,resolution=merge-duplicates',
      ...(init.headers || {}),
    },
  });
  if (!r.ok) throw new Error(`db_${r.status}: ${await r.text()}`);
  const t = await r.text();
  return t ? JSON.parse(t) : null;
}

export async function stripe(path: string, body?: string, method = body ? 'POST' : 'GET') {
  const r = await fetch(`https://api.stripe.com/v1/${path}`, {
    method,
    headers: { authorization: `Bearer ${env('STRIPE_SECRET_KEY')}`, 'content-type': 'application/x-www-form-urlencoded' },
    body,
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`stripe_${r.status}: ${j?.error?.message || ''}`);
  return j;
}
