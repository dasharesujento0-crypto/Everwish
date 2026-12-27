-- EVERWISH update: optional money gifts (GCash, Maya, GoTyme) and a report button.
-- Run AFTER update.sql. Keeps your data. Safe to run more than once.
-- The site only SHOWS the account numbers. It never handles money.

create table if not exists public.tree_wallets (
  tree_id uuid primary key references public.trees(id) on delete cascade,
  gcash text not null default '' check (gcash ~ '^(09[0-9]{9})?$'),
  maya text not null default '' check (maya ~ '^(09[0-9]{9})?$'),
  gotyme text not null default '' check (gotyme ~ '^([0-9]{10,16})?$'),
  account_name text not null,           -- only the hidden form, e.g. "Ma••• Sa•••"
  blocked boolean not null default false, -- tick this to hide a scam's numbers
  updated_at timestamptz not null default now()
);
create table if not exists public.tree_reports (
  id bigint generated always as identity primary key,
  tree_id uuid not null references public.trees(id) on delete cascade,
  actor text not null,
  created_at timestamptz not null default now(),
  unique (tree_id, actor)
);
alter table public.tree_wallets enable row level security;
alter table public.tree_reports enable row level security;
revoke all on public.tree_wallets, public.tree_reports from anon, authenticated;

create or replace function public.get_tree(p_slug text) returns json
language sql stable security definer set search_path = '' as $$
  select (to_jsonb(t) - 'key_hash' - 'id' - 'created_at'
    || jsonb_build_object('unlock_at', a.unlock_at, 'server_now', now(),
       'has_money', exists (select 1 from public.tree_wallets w where w.tree_id = t.id and not w.blocked)))::json
  from public.trees t, public.app_settings a where t.slug = lower(p_slug)
$$;

-- Fetched only when someone taps "Send a money gift", or by the owner when editing.
create or replace function public.get_wallets(p_slug text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('gcash', w.gcash, 'maya', w.maya, 'gotyme', w.gotyme, 'account_name', w.account_name)
  from public.tree_wallets w join public.trees t on t.id = w.tree_id
  where t.slug = lower(p_slug) and not w.blocked
$$;

-- Owner only. All numbers empty = remove. A blank name keeps the saved one.
create or replace function public.save_wallets(p_slug text, p_key text, p_wallets jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_tree uuid := public.owner_tree_id(p_slug, p_key);
  g text := coalesce(p_wallets->>'gcash', '');
  m text := coalesce(p_wallets->>'maya', '');
  y text := coalesce(p_wallets->>'gotyme', '');
  n text := btrim(coalesce(p_wallets->>'account_name', ''));
  v_masked text;
begin
  perform public.hit_limit('wallet', public.actor_key(), 20, interval '1 hour');
  if exists (select 1 from public.tree_wallets w where w.tree_id = v_tree and w.blocked) then raise exception 'blocked'; end if;
  if g || m || y = '' then delete from public.tree_wallets where tree_id = v_tree; return; end if;
  if g !~ '^(09[0-9]{9})?$' or m !~ '^(09[0-9]{9})?$' or y !~ '^([0-9]{10,16})?$' or char_length(n) > 60 then
    raise exception 'wallet';
  end if;
  if n = '' then
    select w.account_name into v_masked from public.tree_wallets w where w.tree_id = v_tree;
  else
    select string_agg(left(part, 2) || '•••', ' ') into v_masked from regexp_split_to_table(n, '\s+') part;
  end if;
  if v_masked is null then raise exception 'wallet'; end if;
  insert into public.tree_wallets (tree_id, gcash, maya, gotyme, account_name) values (v_tree, g, m, y, v_masked)
  on conflict (tree_id) do update set gcash = g, maya = m, gotyme = y, account_name = v_masked, updated_at = now();
end $$;

create or replace function public.report_tree(p_slug text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.hit_limit('report', public.actor_key(), 5, interval '1 hour');
  insert into public.tree_reports (tree_id, actor)
  select t.id, public.actor_key() from public.trees t where t.slug = lower(p_slug)
  on conflict do nothing;
end $$;

revoke execute on function public.get_wallets(text), public.save_wallets(text,text,jsonb), public.report_tree(text) from public, anon, authenticated;
grant execute on function public.get_wallets(text), public.save_wallets(text,text,jsonb), public.report_tree(text) to anon, authenticated;

notify pgrst, 'reload schema';
