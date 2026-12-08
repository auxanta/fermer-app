# Підключення акаунтів, тріалу й оплати

Без цього застосунок працює як раніше (режим без акаунтів). Нижче те, що можете зробити лише ви: створити проєкт і акаунти та передати публічні ключі.

## 1. Supabase (база й вхід)
1. supabase.com → New project (регіон Frankfurt/EU). Збережіть пароль бази.
2. SQL Editor → вставте весь файл `supabase/migrations/001_init.sql` → Run.
3. Authentication → Providers → Email: увімкнено. Для швидкого тесту вимкніть «Confirm email» (для продакшену краще залишити).
4. Authentication → URL Configuration: Site URL = `https://kg180977kab-art.github.io/fermer-app/`.
5. Settings → API: скопіюйте **Project URL** і **anon public key** у `www/config.js` (це публічні значення). **service_role не публікуйте ніколи.**
6. Зробіть себе адміном: зареєструйтесь у застосунку, потім у SQL Editor:
   `insert into public.admins select id from auth.users where email = 'ВАШ@EMAIL';`
7. Промокоди: відкрийте `/admin.html` на сайті, увійдіть і створюйте коди (тариф, днів, ліміт використань, дата завершення).

## 2. Stripe (картки, тріал 14 днів, купони)
1. stripe.com → акаунт, спершу режим Test.
2. Ціни: `STRIPE_SECRET_KEY=sk_test_... node scripts/stripe-setup.mjs` (створить Старт 9/90 €, Господарство 19/190 €, Профі 39/390 €).
3. Купони: Stripe Dashboard → Product catalog → Coupons → створіть купон і Promotion code (вводиться на сторінці оплати).
4. Customer portal: Settings → Billing → Customer portal → увімкніть (скасування, зміна картки).
5. Supabase CLI: `supabase link`, потім
   `supabase secrets set STRIPE_SECRET_KEY=sk_test_... APP_URL=https://kg180977kab-art.github.io/fermer-app SUPABASE_SERVICE_ROLE_KEY=... STRIPE_WEBHOOK_SECRET=whsec_...`
   (SUPABASE_URL і SUPABASE_ANON_KEY дописати теж, якщо їх немає серед автоматичних).
6. Деплой: `supabase functions deploy checkout portal` і `supabase functions deploy stripe-webhook --no-verify-jwt`.
7. Stripe → Developers → Webhooks → Add endpoint: `https://<проєкт>.supabase.co/functions/v1/stripe-webhook`, події `checkout.session.completed`, `customer.subscription.created|updated|deleted`. Signing secret → `STRIPE_WEBHOOK_SECRET` (п. 5).
8. Перевірка: тестова картка 4242 4242 4242 4242.

## 3. Український еквайр (LiqPay / WayForPay)
Ще не підключено: потрібен ваш мерчант-акаунт. Схема бази вже універсальна (`subscriptions.provider`); окрема функція-вебхук додається за тим самим принципом, що `stripe-webhook`.

## Як це працює
- Тариф і доступ визначає лише база (`my_entitlement`): активна підписка або діючий грант від промокоду, береться вищий тариф.
- Клієнт не може сам собі видати доступ: таблиці підписок і грантів закриті правилами RLS, пишуть у них лише функції на сервері.
- Тріал: 14 днів, картка обов'язкова, повторний тріал на тому ж акаунті не дається.
- Без зв'язку діє збережений доступ до 14 днів і до дати закінчення.
- Перед публічним запуском: перенесіть ключ підпису APK у секрет, перевірте ліцензії карт, додайте політику конфіденційності й умови.

## 4. Безпека перед публічним запуском
- **Ключ підпису Android.** Тестовий ключ лежить у репозиторії відкрито, і будь-хто може підписати ним підроблений APK. Для публічного релізу: створіть власний keystore (`keytool -genkey -v -keystore my.keystore -alias fermer -keyalg RSA -keysize 2048 -validity 10000`), закодуйте `base64 -w0 my.keystore` і додайте в GitHub → Settings → Secrets and variables → Actions: `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, (за потреби) `ANDROID_KEY_PASSWORD`, `ANDROID_KEY_ALIAS`. Workflow сам перейде на цей ключ. Після зміни ключа користувачі мають перевстановити застосунок один раз. Зробіть репозиторій приватним, якщо він ще публічний.
- **CORS.** Для функцій задайте `ALLOWED_ORIGINS` (через кому), якщо застосунок живе на іншому домені, ніж `APP_URL`.
- **Supabase Auth.** Увімкніть підтвердження email, мінімальну довжину пароля 8+, CAPTCHA, MFA для адміна.
- **Окремий домен.** Застосунок і `admin.html` краще тримати на власному домені, а не на спільному `github.io`.
- **Дубль підписки.** Якщо клієнт оформив дві підписки, вебхук скасовує другу. Платіж за нею, якщо він був, повертайте вручну в Stripe.
