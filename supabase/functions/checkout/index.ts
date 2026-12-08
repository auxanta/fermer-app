import { authUser, cors, db, env, fail, json, stripe } from '../_shared/env.ts';
import { TRIAL_DAYS, form, lookupKey } from '../_shared/stripe.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
  try {
    const user = await authUser(req);
    if (!user) return json(req, { error: 'unauthorized' }, 401);
    const { tier, period, locale } = await req.json();
    const key = lookupKey(tier, period);

    const prices = await stripe(`prices?${form({ lookup_keys: [key], active: true, limit: 1 })}`);
    const price = prices.data?.[0];
    if (!price) return json(req, { error: 'price_not_found', key }, 400);

    const [profile] = (await db(`profiles?user_id=eq.${user.id}&select=stripe_customer,trial_used`)) || [];
    let customer: string | undefined = profile?.stripe_customer;
    if (!customer) {
      // Ідемпотентний ключ: паралельні виклики не створять двох customers.
      const c = await stripe('customers', form({ email: user.email, metadata: { user_id: user.id } }), 'POST', `cust-${user.id}`);
      customer = c.id;
      await db(`profiles?user_id=eq.${user.id}`, { method: 'PATCH', body: JSON.stringify({ stripe_customer: customer }) });
    }

    // Не продавати другу підписку: перевіряємо і нашу базу, і Stripe (вебхук міг ще не дійти).
    const [mine] = (await db(`subscriptions?user_id=eq.${user.id}&status=in.(trialing,active,past_due)&select=status`)) || [];
    const live = await stripe(`subscriptions?${form({ customer, status: 'all', limit: 10 })}`);
    const hasLive = live.data?.some((x: { status: string }) => ['trialing', 'active', 'past_due', 'unpaid'].includes(x.status));
    if (mine || hasLive) return json(req, { error: 'already_subscribed' }, 409);

    // Тріал лише якщо ще не використаний (прапорець ставить вебхук, коли тріал реально розпочато).
    const giveTrial = !profile?.trial_used;

    const app = env('APP_URL').replace(/\/$/, '');
    const session = await stripe('checkout/sessions', form({
      mode: 'subscription',
      customer,
      client_reference_id: user.id,
      line_items: [{ price: price.id, quantity: 1 }],
      payment_method_collection: 'always',          // картка обов'язкова навіть у тріалі
      allow_promotion_codes: true,                  // купони Stripe
      locale: ['uk', 'en', 'de', 'pl', 'ru'].includes(locale) ? locale : 'auto',
      subscription_data: {
        ...(giveTrial ? { trial_period_days: TRIAL_DAYS } : {}),
        metadata: { user_id: user.id, plan: key },
      },
      metadata: { user_id: user.id, plan: key },
      success_url: `${app}/?pay=ok`,
      cancel_url: `${app}/?pay=cancel`,
    }));
    return json(req, { url: session.url });
  } catch (e) {
    if ((e as Error).message === 'bad_plan') return json(req, { error: 'bad_plan' }, 400);
    return fail(req, e);
  }
});
