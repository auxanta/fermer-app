-- Фермер: акаунти, підписки, промокоди, хмарна копія.
-- Виконати в Supabase → SQL Editor (або supabase db push).

create table if not exists public.profiles(
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  trial_used boolean not null default false,
  stripe_customer text,
  created_at timestamptz not null default now()
);

create table if not exists public.subscriptions(
  user_id uuid primary key references auth.users(id) on delete cascade,
  provider text not null default 'stripe',          -- stripe | liqpay | wayforpay
  provider_sub text,
  tier text not null check (tier in ('start','farm','pro')),
  period text not null default 'month' check (period in ('month','year')),
  status text not null,                              -- trialing | active | past_due | canceled | ...
  trial_end timestamptz,
  current_period_end timestamptz,
  cancel_at_period_end boolean not null default false,
  updated_at timestamptz not null default now()
);

create table if not exists public.promo_codes(
  code text primary key check (code = upper(code)),
  tier text not null check (tier in ('start','farm','pro')),
  days int not null check (days between 1 and 3650),
  max_uses int,                                      -- null = без обмеження
  uses int not null default 0,
  expires_at timestamptz,
  active boolean not null default true,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.promo_redemptions(
  code text not null references public.promo_codes(code),
  user_id uuid not null references auth.users(id) on delete cascade,
  redeemed_at timestamptz not null default now(),
  primary key(code, user_id)
);

create table if not exists public.grants(
  id bigserial primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  tier text not null check (tier in ('start','farm','pro')),
  until timestamptz not null,
  source text not null,                              -- promo:КОД | admin
  created_at timestamptz not null default now()
);
create index if not exists grants_user on public.grants(user_id);

create table if not exists public.user_backups(
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null check (pg_column_size(data) < 4000000),
  updated_at timestamptz not null default now()
);

create table if not exists public.promo_attempts(
  user_id uuid not null references auth.users(id) on delete cascade,
  at timestamptz not null default now()
);
create index if not exists promo_attempts_user on public.promo_attempts(user_id, at);
alter table public.promo_attempts enable row level security; -- без політик: лише функції

create table if not exists public.admins(user_id uuid primary key references auth.users(id) on delete cascade);

-- RLS: клієнт читає лише своє; пише лише резервну копію. Решту змінюють функції/вебхуки (service role).
alter table public.profiles enable row level security;
alter table public.subscriptions enable row level security;
alter table public.promo_codes enable row level security;
alter table public.promo_redemptions enable row level security;
alter table public.grants enable row level security;
alter table public.user_backups enable row level security;
alter table public.admins enable row level security;

create policy "own profile" on public.profiles for select using (user_id = auth.uid());
create policy "own sub" on public.subscriptions for select using (user_id = auth.uid());
create policy "own grants" on public.grants for select using (user_id = auth.uid());
create policy "own redemptions" on public.promo_redemptions for select using (user_id = auth.uid());
create policy "own backup read" on public.user_backups for select using (user_id = auth.uid());
-- promo_codes та admins: політик немає → напряму з клієнта недоступні.

-- Новий користувач → профіль.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.profiles(user_id, email) values (new.id, new.email) on conflict do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

create or replace function public.tier_rank(t text) returns int language sql immutable as $$
  select case t when 'pro' then 3 when 'farm' then 2 when 'start' then 1 else 0 end $$;

-- Єдине джерело правди про доступ: найвищий з активної підписки та діючих грантів.
create or replace function public.my_entitlement() returns jsonb
language plpgsql stable security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid();
  s public.subscriptions;
  g record;
  best_tier text := null; best_until timestamptz := null; best_src text := null;
  trial boolean := false; cancel boolean := false;
  lim jsonb; had_sub boolean;
begin
  if uid is null then return jsonb_build_object('active', false, 'reason', 'anonymous'); end if;
  select * into s from public.subscriptions where user_id = uid;
  had_sub := found;
  if had_sub and s.status in ('trialing','active','past_due')
     and coalesce(s.current_period_end, s.trial_end, now() - interval '1 day') > now() then
    best_tier := s.tier;
    best_until := coalesce(s.current_period_end, s.trial_end);
    best_src := 'subscription';
    trial := (s.status = 'trialing');
    cancel := s.cancel_at_period_end;
  end if;
  for g in select * from public.grants where user_id = uid and until > now() loop
    if best_tier is null or public.tier_rank(g.tier) > public.tier_rank(best_tier) then
      best_tier := g.tier; best_until := g.until; best_src := g.source; trial := false; cancel := false;
    end if;
  end loop;
  if best_tier is null then
    return jsonb_build_object('active', false, 'reason', case when had_sub then 'expired' else 'none' end,
      'trial_used', coalesce((select trial_used from public.profiles where user_id = uid), false));
  end if;
  lim := case best_tier
    when 'start' then '{"fields":5,"users":1,"reports":true,"cloud":false}'::jsonb
    when 'farm'  then '{"fields":30,"users":3,"reports":true,"cloud":true}'::jsonb
    else              '{"fields":null,"users":10,"reports":true,"cloud":true}'::jsonb end;
  return jsonb_build_object('active', true, 'tier', best_tier, 'until', best_until, 'source', best_src,
    'trial', trial, 'cancel_at_period_end', cancel, 'limits', lim,
    'trial_used', coalesce((select trial_used from public.profiles where user_id = uid), false));
end $$;

create or replace function public.cloud_allowed() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce((public.my_entitlement()->'limits'->>'cloud')::boolean, false) $$;
grant execute on function public.cloud_allowed() to authenticated;
-- запис хмарної копії лише для тарифів із cloud=true (Господарство, Профі)
create policy "own backup write" on public.user_backups for insert with check (user_id = auth.uid() and public.cloud_allowed());
create policy "own backup update" on public.user_backups for update using (user_id = auth.uid()) with check (user_id = auth.uid() and public.cloud_allowed());

-- Погашення власного коду доступу (не Stripe-купону).
create or replace function public.redeem_promo(p_code text) returns jsonb
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  uid uuid := auth.uid();
  c public.promo_codes;
  v_code text := upper(trim(coalesce(p_code,'')));
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  -- ліміт спроб: 5 за 15 хв. Помилки повертаються значенням (не raise), щоб запис спроби не відкотився.
  if (select count(*) from public.promo_attempts where user_id = uid and at > now() - interval '15 minutes') >= 5 then
    return jsonb_build_object('error', 'rate_limited');
  end if;
  select * into c from public.promo_codes where promo_codes.code = v_code for update;
  if not found or not c.active
     or (c.expires_at is not null and c.expires_at < now())
     or (c.max_uses is not null and c.uses >= c.max_uses)
     or exists(select 1 from public.promo_redemptions r where r.code = c.code and r.user_id = uid) then
    insert into public.promo_attempts(user_id) values (uid);
    return jsonb_build_object('error', 'promo_invalid');   -- однакова відповідь для всіх причин
  end if;
  insert into public.promo_redemptions(code, user_id) values (c.code, uid);
  update public.promo_codes set uses = uses + 1 where promo_codes.code = c.code;
  insert into public.grants(user_id, tier, until, source)
    values (uid, c.tier, now() + make_interval(days => c.days), 'promo:' || c.code);
  return public.my_entitlement();
end $$;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists(select 1 from public.admins where user_id = auth.uid()) $$;

create or replace function public.admin_list_promos() returns setof public.promo_codes
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  return query select * from public.promo_codes order by created_at desc;
end $$;

create or replace function public.admin_save_promo(p_code text, p_tier text, p_days int,
  p_max_uses int, p_expires timestamptz, p_active boolean, p_note text) returns public.promo_codes
language plpgsql security definer set search_path = public, pg_temp as $$
declare r public.promo_codes;
begin
  if not public.is_admin() then raise exception 'forbidden'; end if;
  if length(trim(coalesce(p_code,''))) < 6 then raise exception 'bad_code'; end if;
  insert into public.promo_codes(code, tier, days, max_uses, expires_at, active, note)
    values (upper(trim(p_code)), p_tier, p_days, p_max_uses, p_expires, coalesce(p_active, true), p_note)
  on conflict (code) do update set tier = excluded.tier, days = excluded.days, max_uses = excluded.max_uses,
    expires_at = excluded.expires_at, active = excluded.active, note = excluded.note
  returning * into r;
  return r;
end $$;

revoke all on function public.admin_list_promos() from public, anon;
revoke all on function public.admin_save_promo(text,text,int,int,timestamptz,boolean,text) from public, anon;
revoke all on function public.redeem_promo(text) from public, anon;
revoke all on function public.my_entitlement() from public, anon;
grant execute on function public.my_entitlement() to authenticated;
grant execute on function public.redeem_promo(text) to authenticated;
grant execute on function public.is_admin() to authenticated;
grant execute on function public.admin_list_promos() to authenticated;
grant execute on function public.admin_save_promo(text,text,int,int,timestamptz,boolean,text) to authenticated;
