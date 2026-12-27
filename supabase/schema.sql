-- EVERWISH database. Supabase dashboard > SQL Editor > paste all > Run (once).
-- There are no accounts. The browser cannot touch any table; it can only call
-- the functions at the bottom. The tree owner proves ownership with a secret key.

-- When sealed wishes open. Change it in Table Editor to test, then change it back.
create table public.app_settings (
  id boolean primary key default true check (id),
  unlock_at timestamptz not null
);
insert into public.app_settings (unlock_at) values ('2027-01-01 00:00:00+08');

create table public.trees (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'),
  key_hash bytea not null,                       -- only a fingerprint of the secret key is stored
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  message text not null default '' check (char_length(message) <= 1000),
  lights text not null default 'warm' check (lights in ('warm','pink','mint','blue','rainbow')),
  paper text not null default 'kraft' check (paper in ('kraft','ivory','blush','mint')),
  ground text not null default 'moss' check (ground in ('moss','snow','blossom','moonstone')),
  leaves text not null default 'aurora' check (leaves in ('aurora','blossom','emerald','golden','frost','none')),
  butterflies boolean not null default true,
  sky text not null default 'midnight' check (sky in ('midnight','aurora','dusk','ember')),
  topper text not null default 'year' check (topper in ('year','star','none')),
  fireworks boolean not null default true,
  snow boolean not null default true,
  accepts_wishes boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  tree_id uuid not null references public.trees(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 24),
  message text not null check (char_length(message) between 1 and 10000),
  kind text not null default 'tag' check (kind in ('tag','ribbon','scarf','flower','present','cookie','money')),
  created_at timestamptz not null default now()
);
create index on public.wishes (tree_id, created_at);

-- People who say they sent a treat. Nothing is shown until YOU set approved = true
-- (Table Editor > supporters) after seeing the money in your wallet app.
create table public.supporters (
  id uuid primary key default gen_random_uuid(),   -- only the supporter's browser gets this
  name text not null check (char_length(name) between 1 and 40),
  message text not null default '' check (char_length(message) <= 2000),
  treat text not null check (treat in ('cookies','coffee','milktea','custom')),
  amount int not null check (amount between 1 and 100000),
  method text not null check (method in ('gcash','maya','gotyme')),
  reference text not null check (char_length(reference) between 4 and 40),
  is_public boolean not null default true,
  approved boolean not null default false,
  reply text not null default '' check (char_length(reply) <= 2000),
  created_at timestamptz not null default now()
);

create table public.rate_events (
  id bigint generated always as identity primary key,
  actor text not null,
  kind text not null,
  created_at timestamptz not null default now()
);
create index on public.rate_events (kind, actor, created_at);

-- Lock every table: no policies and no grants means the browser gets nothing.
alter table public.app_settings enable row level security;
alter table public.trees enable row level security;
alter table public.wishes enable row level security;
alter table public.supporters enable row level security;
alter table public.rate_events enable row level security;
revoke all on public.app_settings, public.trees, public.wishes, public.supporters, public.rate_events from anon, authenticated;

-- Internal helpers -----------------------------------------------------------
create function public.actor_key() returns text language sql stable set search_path = '' as $$
  -- A scrambled form of the visitor's IP address. The raw address is not stored.
  select md5('everwish:' || coalesce(
    nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip',
    split_part(nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for', ',', 1),
    'unknown'))
$$;

create function public.hit_limit(p_kind text, p_actor text, p_max int, p_window interval)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtext(p_kind || p_actor));
  delete from public.rate_events where created_at < now() - interval '1 day';
  if (select count(*) from public.rate_events
      where kind = p_kind and actor = p_actor and created_at > now() - p_window) >= p_max then
    raise exception 'rate_limited';
  end if;
  insert into public.rate_events (kind, actor) values (p_kind, p_actor);
end $$;

create function public.owner_tree_id(p_slug text, p_key text) returns uuid
language plpgsql stable security definer set search_path = '' as $$
declare v uuid;
begin
  select t.id into v from public.trees t
   where t.slug = lower(p_slug) and t.key_hash = sha256(convert_to(coalesce(p_key, ''), 'UTF8'));
  if v is null then raise exception 'bad_key'; end if;
  return v;
end $$;

-- Public functions -----------------------------------------------------------
create function public.create_tree(p_slug text, p_tree jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare v_key text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if lower(p_slug) in ('admin','api','u','create','support','privacy','terms','everwish','demo') then
    raise exception 'slug_taken';
  end if;
  perform public.hit_limit('create', public.actor_key(), 20, interval '1 day');
  begin
    insert into public.trees (slug, key_hash, display_name, message, lights, paper, ground, leaves, butterflies, sky, topper, fireworks, snow)
    values (lower(p_slug), sha256(convert_to(v_key, 'UTF8')),
      btrim(p_tree->>'display_name'), btrim(coalesce(p_tree->>'message', '')),
      p_tree->>'lights', p_tree->>'paper', p_tree->>'ground', p_tree->>'leaves',
      (p_tree->>'butterflies')::boolean, p_tree->>'sky', p_tree->>'topper',
      (p_tree->>'fireworks')::boolean, (p_tree->>'snow')::boolean);
  exception when unique_violation then raise exception 'slug_taken';
  end;
  return v_key;   -- shown to the creator once; it cannot be recovered
end $$;

create function public.get_tree(p_slug text) returns json
language sql stable security definer set search_path = '' as $$
  select (to_jsonb(t) - 'key_hash' - 'id' - 'created_at'
    || jsonb_build_object('unlock_at', a.unlock_at, 'server_now', now()))::json
  from public.trees t, public.app_settings a where t.slug = lower(p_slug)
$$;

-- What everyone sees hanging on the tree: the sender's name, never the message.
create function public.list_ornaments(p_slug text)
returns table (id uuid, author_name text, kind text)
language sql stable security definer set search_path = '' as $$
  select w.id, w.author_name, w.kind from public.wishes w join public.trees t on t.id = w.tree_id
  where t.slug = lower(p_slug) order by w.created_at limit 200
$$;

-- p_trap is a hidden form field. People leave it empty; simple bots fill it in.
create function public.submit_wish(p_slug text, p_name text, p_message text, p_kind text, p_trap text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_tree uuid;
  v_name text := btrim(coalesce(p_name, ''));
  v_msg  text := btrim(coalesce(p_message, ''));
begin
  if coalesce(p_trap, '') <> '' then return; end if;
  select t.id into v_tree from public.trees t where t.slug = lower(p_slug) and t.accepts_wishes;
  if v_tree is null then raise exception 'closed'; end if;
  if char_length(v_name) not between 1 and 24 or char_length(v_msg) not between 1 and 10000 then
    raise exception 'invalid';
  end if;
  if exists (select 1 from public.wishes w where w.tree_id = v_tree and w.message = v_msg and w.author_name = v_name) then
    raise exception 'duplicate';
  end if;
  -- Classmates often share one Wi-Fi address, so this limit is generous.
  perform public.hit_limit('wish', public.actor_key(), 15, interval '10 minutes');
  if (select count(*) from public.wishes w where w.tree_id = v_tree) >= 200 then raise exception 'full'; end if;
  insert into public.wishes (tree_id, author_name, message, kind) values (v_tree, v_name, v_msg, p_kind);
end $$;

-- Owner only. Before the unlock time, message text is not returned at all.
create function public.owner_wishes(p_slug text, p_key text)
returns table (id uuid, author_name text, kind text, message text, created_at timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  v_tree uuid := public.owner_tree_id(p_slug, p_key);
  v_open boolean := (select now() >= a.unlock_at from public.app_settings a);
begin
  return query select w.id, w.author_name, w.kind, case when v_open then w.message end, w.created_at
    from public.wishes w where w.tree_id = v_tree order by w.created_at;
end $$;

create function public.owner_update_tree(p_slug text, p_key text, p_tree jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_tree uuid := public.owner_tree_id(p_slug, p_key);
begin
  update public.trees set
    display_name = btrim(p_tree->>'display_name'), message = btrim(coalesce(p_tree->>'message', '')),
    lights = p_tree->>'lights', paper = p_tree->>'paper', ground = p_tree->>'ground', leaves = p_tree->>'leaves',
    butterflies = (p_tree->>'butterflies')::boolean, sky = p_tree->>'sky',
    topper = p_tree->>'topper', fireworks = (p_tree->>'fireworks')::boolean, snow = (p_tree->>'snow')::boolean,
    accepts_wishes = (p_tree->>'accepts_wishes')::boolean
  where id = v_tree;
end $$;

create function public.owner_delete_wish(p_slug text, p_key text, p_wish uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_tree uuid := public.owner_tree_id(p_slug, p_key);
begin delete from public.wishes where id = p_wish and tree_id = v_tree; end $$;

create function public.owner_delete_tree(p_slug text, p_key text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_tree uuid := public.owner_tree_id(p_slug, p_key);
begin delete from public.trees where id = v_tree; end $$;

-- Supporters -------------------------------------------------------------------
create function public.submit_support(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v uuid;
begin
  if coalesce(p->>'trap', '') <> '' then return gen_random_uuid(); end if;
  perform public.hit_limit('support', public.actor_key(), 5, interval '1 hour');
  if (select count(*) from public.supporters s where not s.approved) >= 500 then raise exception 'full'; end if;
  insert into public.supporters (name, message, treat, amount, method, reference, is_public)
  values (btrim(coalesce(p->>'name', '')), btrim(coalesce(p->>'message', '')), p->>'treat',
    (p->>'amount')::int, p->>'method', btrim(coalesce(p->>'reference', '')), coalesce((p->>'is_public')::boolean, false))
  returning id into v;
  return v;
end $$;

-- The public wall: confirmed and public only. Never amounts or reference numbers.
create function public.list_supporters()
returns table (name text, message text, "treat" text, reply text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select s.name, s.message, s.treat, s.reply, s.created_at from public.supporters s
  where s.approved and s.is_public order by s.created_at desc limit 50
$$;

create function public.support_status(p_claim uuid) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object('approved', s.approved, 'name', s.name, 'reply', s.reply)
  from public.supporters s where s.id = p_claim
$$;

revoke execute on function public.submit_support(jsonb), public.list_supporters(), public.support_status(uuid) from public, anon, authenticated;
grant execute on function public.submit_support(jsonb), public.list_supporters(), public.support_status(uuid) to anon, authenticated;

revoke execute on function public.actor_key(), public.hit_limit(text,text,int,interval), public.owner_tree_id(text,text),
  public.create_tree(text,jsonb), public.get_tree(text), public.list_ornaments(text),
  public.submit_wish(text,text,text,text,text), public.owner_wishes(text,text),
  public.owner_update_tree(text,text,jsonb), public.owner_delete_wish(text,text,uuid),
  public.owner_delete_tree(text,text) from public, anon, authenticated;
grant execute on function public.create_tree(text,jsonb), public.get_tree(text), public.list_ornaments(text),
  public.submit_wish(text,text,text,text,text), public.owner_wishes(text,text),
  public.owner_update_tree(text,text,jsonb), public.owner_delete_wish(text,text,uuid),
  public.owner_delete_tree(text,text) to anon, authenticated;
