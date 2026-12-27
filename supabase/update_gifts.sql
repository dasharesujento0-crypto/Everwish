-- EVERWISH update: stickers and money notes on a gift.
-- Run AFTER update.sql and update_money.sql. Keeps your data. Safe to run more than once.
-- The money itself goes wallet to wallet. This only records what the friend says they sent.

alter table public.wishes add column if not exists sticker text not null default '' check (char_length(sticker) <= 8);
alter table public.wishes add column if not exists amount int check (amount between 1 and 100000);
alter table public.wishes add column if not exists method text check (method in ('gcash','maya','gotyme'));
alter table public.wishes add column if not exists reference text check (char_length(reference) between 4 and 40);

-- Same rules as a normal gift (it calls submit_wish), plus the extras.
create or replace function public.submit_gift(p_slug text, p jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_tree uuid;
  v_amount int := nullif(p->>'amount', '')::int;
  v_method text := nullif(p->>'method', '');
  v_ref text := nullif(btrim(coalesce(p->>'reference', '')), '');
begin
  if coalesce(p->>'trap', '') <> '' then return; end if;
  select t.id into v_tree from public.trees t where t.slug = lower(p_slug);
  if v_amount is not null and (v_method is null or v_ref is null
      or not exists (select 1 from public.tree_wallets w where w.tree_id = v_tree and not w.blocked)) then
    raise exception 'invalid';
  end if;
  perform public.submit_wish(p_slug, p->>'author_name', p->>'message', p->>'kind', '');
  update public.wishes w set sticker = coalesce(p->>'sticker', ''), amount = v_amount,
    method = case when v_amount is not null then v_method end,
    reference = case when v_amount is not null then v_ref end
  where w.tree_id = v_tree and w.author_name = btrim(p->>'author_name') and w.message = btrim(p->>'message');
end $$;

-- Stickers are seen by everyone. Amounts and reference numbers are not.
create or replace function public.list_stickers(p_slug text)
returns table (id uuid, sticker text)
language sql stable security definer set search_path = '' as $$
  select w.id, w.sticker from public.wishes w join public.trees t on t.id = w.tree_id
  where t.slug = lower(p_slug) and w.sticker <> ''
$$;

-- Owner only. Shown right away so the money can be checked; messages stay sealed.
create or replace function public.owner_extras(p_slug text, p_key text)
returns table (id uuid, sticker text, amount int, method text, reference text)
language plpgsql stable security definer set search_path = '' as $$
declare v_tree uuid := public.owner_tree_id(p_slug, p_key);
begin
  return query select w.id, w.sticker, w.amount, w.method, w.reference from public.wishes w where w.tree_id = v_tree;
end $$;

revoke execute on function public.submit_gift(text,jsonb), public.list_stickers(text), public.owner_extras(text,text) from public, anon, authenticated;
grant execute on function public.submit_gift(text,jsonb), public.list_stickers(text), public.owner_extras(text,text) to anon, authenticated;

notify pgrst, 'reload schema';
