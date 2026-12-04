// Створює продукти й ціни Stripe з lookup_key (start_month, start_year, ...). Безпечно запускати повторно.
// Запуск:  STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs
const KEY = process.env.STRIPE_SECRET_KEY;
if (!KEY) { console.error('Задайте STRIPE_SECRET_KEY (спершу тестовий sk_test_...)'); process.exit(1); }
const PLANS = { start: ['Фермер Старт', 900, 9000], farm: ['Фермер Господарство', 1900, 19000], pro: ['Фермер Профі', 3900, 39000] };
const call = async (path, body) => {
  const r = await fetch('https://api.stripe.com/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: 'Bearer ' + KEY, 'content-type': 'application/x-www-form-urlencoded' },
    body: body ? new URLSearchParams(body).toString() : undefined,
  });
  const j = await r.json(); if (!r.ok) throw new Error(path + ': ' + (j.error?.message || r.status)); return j;
};
for (const [tier, [name, month, year]] of Object.entries(PLANS)) {
  const found = await call(`prices?lookup_keys[]=${tier}_month&active=true`);
  let product = found.data[0]?.product;
  if (!product) product = (await call('products', { name, 'metadata[tier]': tier })).id;
  for (const [period, amount, interval] of [['month', month, 'month'], ['year', year, 'year']]) {
    const lk = `${tier}_${period}`;
    if ((await call(`prices?lookup_keys[]=${lk}&active=true`)).data.length) { console.log('є  ', lk); continue; }
    await call('prices', { product, currency: 'eur', unit_amount: amount, 'recurring[interval]': interval, lookup_key: lk, 'metadata[tier]': tier });
    console.log('нова', lk, amount / 100, '€');
  }
}
