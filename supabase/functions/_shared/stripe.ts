// Чисті функції без залежності від Deno — тестуються в Node.
export const TIERS = ['start', 'farm', 'pro'] as const;
export const PERIODS = ['month', 'year'] as const;
export const TRIAL_DAYS = 14;

export function lookupKey(tier: string, period: string): string {
  if (!(TIERS as readonly string[]).includes(tier) || !(PERIODS as readonly string[]).includes(period)) {
    throw new Error('bad_plan');
  }
  return `${tier}_${period}`;
}

/** Stripe приймає application/x-www-form-urlencoded з ключами виду a[b][0]=c */
export function form(obj: Record<string, unknown>, prefix = ''): string {
  const out: string[] = [];
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const key = prefix ? `${prefix}[${k}]` : k;
    if (Array.isArray(v)) {
      v.forEach((x, i) => {
        if (x && typeof x === 'object') out.push(form(x as Record<string, unknown>, `${key}[${i}]`));
        else out.push(`${encodeURIComponent(`${key}[${i}]`)}=${encodeURIComponent(String(x))}`);
      });
    } else if (typeof v === 'object') out.push(form(v as Record<string, unknown>, key));
    else out.push(`${encodeURIComponent(key)}=${encodeURIComponent(String(v))}`);
  }
  return out.filter(Boolean).join('&');
}

const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

export async function hmacHex(secret: string, msg: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg)));
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

/** Перевіряє заголовок Stripe-Signature (t=…,v1=…). */
export async function verifyStripeSignature(payload: string, header: string | null, secret: string, nowSec = Math.floor(Date.now() / 1000), tolerance = 300): Promise<boolean> {
  if (!header || !secret) return false;
  const parts = header.split(',').map((p) => p.trim().split('='));
  const t = parts.find((p) => p[0] === 't')?.[1];
  const sigs = parts.filter((p) => p[0] === 'v1').map((p) => p[1]);
  if (!t || !sigs.length || !/^\d+$/.test(t)) return false;
  if (Math.abs(nowSec - Number(t)) > tolerance) return false;
  const expected = await hmacHex(secret, `${t}.${payload}`);
  return sigs.some((s) => safeEqual(s, expected));
}

const iso = (s?: number | null) => (s ? new Date(s * 1000).toISOString() : null);

/** Підписка Stripe → рядок таблиці subscriptions. Повертає null, якщо план не розпізнано. */
export function subscriptionRow(sub: any, userId: string) {
  const item = sub?.items?.data?.[0];
  const lk: string | undefined = item?.price?.lookup_key || sub?.metadata?.plan;
  const [tier, period] = (lk || '').split('_');
  if (!(TIERS as readonly string[]).includes(tier) || !(PERIODS as readonly string[]).includes(period)) return null;
  return {
    user_id: userId,
    provider: 'stripe',
    provider_sub: sub.id,
    tier,
    period,
    status: sub.status,
    trial_end: iso(sub.trial_end),
    current_period_end: iso(sub.current_period_end ?? item?.current_period_end),
    cancel_at_period_end: !!sub.cancel_at_period_end,
    updated_at: new Date().toISOString(),
  };
}
