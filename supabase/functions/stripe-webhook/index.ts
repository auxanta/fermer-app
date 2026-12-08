import { db, env, stripe } from '../_shared/env.ts';
import { form, subscriptionRow, verifyStripeSignature } from '../_shared/stripe.ts';

// Вебхук викликає Stripe (без JWT): деплоїти з --no-verify-jwt.
Deno.serve(async (req: Request) => {
  const payload = await req.text();
  const ok = await verifyStripeSignature(payload, req.headers.get('stripe-signature'), env('STRIPE_WEBHOOK_SECRET'));
  if (!ok) return new Response('bad signature', { status: 400 });
  const ev = JSON.parse(payload);
  try {
    const obj = ev.data.object;
    if (ev.type === 'checkout.session.completed') {
      const uid = obj.client_reference_id || obj.metadata?.user_id;
      if (uid) await db(`profiles?user_id=eq.${uid}`, { method: 'PATCH', body: JSON.stringify({ stripe_customer: obj.customer, trial_used: true }) });
    } else if (ev.type.startsWith('customer.subscription.')) {
      let uid = obj.metadata?.user_id as string | undefined;
      if (!uid) {
        const [p] = (await db(`profiles?stripe_customer=eq.${obj.customer}&select=user_id`)) || [];
        uid = p?.user_id;
      }
      if (uid) {
        // Не довіряємо порядку доставки: беремо актуальний стан підписки зі Stripe.
        let sub = obj;
        if (ev.type !== 'customer.subscription.deleted') {
          try { sub = await stripe(`subscriptions/${obj.id}`); } catch { sub = obj; }
        }
        // Дубль: друга живa підписка того ж клієнта (дві сесії Checkout) — скасовуємо нову. Платіж, якщо був, повертати вручну.
        if (ev.type === 'customer.subscription.created' && obj.customer) {
          const others = await stripe(`subscriptions?${form({ customer: obj.customer, status: 'all', limit: 10 })}`);
          const dup = others.data?.some((x: { id: string; status: string }) => x.id !== obj.id && ['trialing', 'active', 'past_due', 'unpaid'].includes(x.status));
          if (dup) { await stripe(`subscriptions/${obj.id}`, undefined, 'DELETE'); return new Response('duplicate canceled'); }
        }
        const row = subscriptionRow(sub, uid);
        if (row) await db('subscriptions?on_conflict=user_id', { method: 'POST', body: JSON.stringify(row) });
        if (sub.status === 'trialing' || sub.status === 'active')
          await db(`profiles?user_id=eq.${uid}`, { method: 'PATCH', body: JSON.stringify({ trial_used: true }) });
      }
    }
    return new Response('ok');
  } catch (e) {
    console.error(e);
    return new Response('error', { status: 500 }); // Stripe повторить доставку
  }
});
