import { authUser, cors, db, env, json, stripe } from '../_shared/env.ts';
import { form } from '../_shared/stripe.ts';

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors(req) });
  try {
    const user = await authUser(req);
    if (!user) return json(req, { error: 'unauthorized' }, 401);
    const [p] = (await db(`profiles?user_id=eq.${user.id}&select=stripe_customer`)) || [];
    if (!p?.stripe_customer) return json(req, { error: 'no_customer' }, 400);
    const s = await stripe('billing_portal/sessions', form({ customer: p.stripe_customer, return_url: env('APP_URL') }));
    return json(req, { url: s.url });
  } catch (e) {
    console.error(e);
    return json(req, { error: String((e as Error).message || e) }, 500);
  }
});
