-- EVERWISH database. Run once: Supabase dashboard > SQL Editor > paste all > Run.
-- Rule of thumb: visitors never touch tables directly. They can only call the
-- functions at the bottom, which check every input. Owners see only their own rows.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 40),
  updated_at timestamptz not null default now()
);

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  slug text not null unique check (slug ~ '^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$'),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 40),
  celebration text not null check (celebration in ('newyear','valentines','birthday','friendship','graduation','christmas','memories')),
  environment text not null check (environment in ('garden','tree')),
  background text not null default 'midnight' check (background in ('midnight','aurora','dusk')),
  accent text not null default '#FADCFE' check (accent ~ '^#[0-9A-Fa-f]{6}$'),
  decoration text not null default 'mixed' check (decoration in ('mixed','stars','blooms','orbs')),
  message text not null default '' check (char_length(message) <= 160),
  is_published boolean not null default true,
  accepts_wishes boolean not null default true,
  show_wishes boolean not null default true,
  created_at timestamptz not null default now()
);
create index on public.spaces (owner_id);

create table public.wishes (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces(id) on delete cascade,
  author_name text not null check (char_length(author_name) between 1 and 40),
  category text not null check (category in ('newyear','memory','appreciation','encouragement','letter','prediction')),
  message text not null check (char_length(message) between 1 and 500),
  is_private boolean not null default false,
  is_hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index on public.wishes (space_id, created_at);

create table public.reports (
  wish_id uuid not null references public.wishes(id) on delete cascade,
  reporter text not null,
  reason text not null default '' check (char_length(reason) <= 200),
  created_at timestamptz not null default now(),
  primary key (wish_id, reporter)
);

create table public.support_notes (
  id uuid primary key default gen_random_uuid(),
  treat text not null check (treat in ('milktea','coffee','cookies')),
  message text not null check (char_length(message) between 1 and 300),
  created_at timestamptz not null default now()
);

create table public.rate_events (
  id bigint generated always as identity primary key,
  actor text not null,
  kind text not null,
  created_at timestamptz not null default now()
);
create index on public.rate_events (kind, actor, created_at);

-- Row Level Security --------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.wishes enable row level security;
alter table public.reports enable row level security;
alter table public.support_notes enable row level security;   -- no policies: read it in the dashboard only
alter table public.rate_events enable row level security;     -- no policies: internal

revoke all on public.profiles, public.spaces, public.wishes, public.reports,
  public.support_notes, public.rate_events from anon, authenticated;

grant select, insert, update on public.profiles to authenticated;
create policy own_profile on public.profiles for all to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

grant select, insert, update, delete on public.spaces to authenticated;
create policy own_spaces on public.spaces for all to authenticated
  using (owner_id = auth.uid()) with check (owner_id = auth.uid());

-- Owners may read and delete wishes, and may change only "is_hidden".
grant select, delete on public.wishes to authenticated;
grant update (is_hidden) on public.wishes to authenticated;
create policy owner_reads on public.wishes for select to authenticated
  using (exists (select 1 from public.spaces s where s.id = space_id and s.owner_id = auth.uid()));
create policy owner_hides on public.wishes for update to authenticated
  using (exists (select 1 from public.spaces s where s.id = space_id and s.owner_id = auth.uid()));
create policy owner_deletes on public.wishes for delete to authenticated
  using (exists (select 1 from public.spaces s where s.id = space_id and s.owner_id = auth.uid()));

-- Limit each account to 10 spaces.
create function public.limit_spaces() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if (select count(*) from public.spaces where owner_id = new.owner_id) >= 10 then
    raise exception 'space_limit';
  end if;
  return new;
end $$;
create trigger spaces_limit before insert on public.spaces for each row execute function public.limit_spaces();

-- Helpers (not callable from the browser) -----------------------------------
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

-- Public functions ------------------------------------------------------------
create function public.get_space(p_slug text) returns json
language sql stable security definer set search_path = '' as $$
  select json_build_object(
    'id', s.id, 'slug', s.slug, 'display_name', s.display_name, 'celebration', s.celebration,
    'environment', s.environment, 'background', s.background, 'accent', s.accent,
    'decoration', s.decoration, 'message', s.message, 'accepts_wishes', s.accepts_wishes,
    'show_wishes', s.show_wishes, 'is_published', s.is_published)
  from public.spaces s
  where s.slug = lower(p_slug) and (s.is_published or s.owner_id = auth.uid())
$$;

-- Private wishes come back with NO name and NO text.
create function public.list_wishes(p_slug text)
returns table (id uuid, category text, is_private boolean, author_name text, message text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select w.id, w.category, w.is_private,
         case when w.is_private then null else w.author_name end,
         case when w.is_private then null else w.message end,
         w.created_at
  from public.wishes w join public.spaces s on s.id = w.space_id
  where s.slug = lower(p_slug) and s.is_published and s.show_wishes and not w.is_hidden
  order by w.created_at desc limit 150
$$;

-- p_trap is a hidden form field. People leave it empty; simple bots fill it in.
create function public.submit_wish(p_slug text, p_name text, p_category text, p_message text,
  p_private boolean default false, p_trap text default '')
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_space uuid;
  v_name text := btrim(coalesce(p_name, ''));
  v_msg  text := btrim(coalesce(p_message, ''));
begin
  if coalesce(p_trap, '') <> '' then return; end if;
  select s.id into v_space from public.spaces s
    where s.slug = lower(p_slug) and s.is_published and s.accepts_wishes;
  if v_space is null then raise exception 'closed'; end if;
  if char_length(v_name) not between 1 and 40 or char_length(v_msg) not between 1 and 500 then
    raise exception 'invalid';
  end if;
  if (select count(*) from regexp_matches(v_msg, '(https?://|www\.)', 'gi')) > 1 then
    raise exception 'too_many_links';
  end if;
  if exists (select 1 from public.wishes w where w.space_id = v_space and w.message = v_msg
             and w.created_at > now() - interval '1 day') then
    raise exception 'duplicate';
  end if;
  perform public.hit_limit('wish', public.actor_key(), 5, interval '10 minutes');
  perform public.hit_limit('space', v_space::text, 60, interval '1 hour');
  if (select count(*) from public.wishes w where w.space_id = v_space) >= 500 then
    raise exception 'full';
  end if;
  insert into public.wishes (space_id, author_name, category, message, is_private)
  values (v_space, v_name, p_category, v_msg, coalesce(p_private, false));
end $$;

-- Three reports from different networks hide a wish until the owner reviews it.
create function public.report_wish(p_wish uuid, p_reason text default '')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.wishes w join public.spaces s on s.id = w.space_id
     where w.id = p_wish and s.is_published and s.show_wishes and not w.is_private and not w.is_hidden) then
    return;
  end if;
  perform public.hit_limit('report', public.actor_key(), 10, interval '1 hour');
  insert into public.reports (wish_id, reporter, reason)
  values (p_wish, public.actor_key(), left(coalesce(p_reason, ''), 200)) on conflict do nothing;
  if (select count(*) from public.reports r where r.wish_id = p_wish) = 3 then
    update public.wishes set is_hidden = true where id = p_wish;
  end if;
end $$;

create function public.send_support_note(p_treat text, p_message text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform public.hit_limit('note', public.actor_key(), 3, interval '1 hour');
  insert into public.support_notes (treat, message) values (p_treat, btrim(p_message));
end $$;

revoke execute on function public.limit_spaces(), public.actor_key(),
  public.hit_limit(text,text,int,interval), public.get_space(text), public.list_wishes(text),
  public.submit_wish(text,text,text,text,boolean,text), public.report_wish(uuid,text),
  public.send_support_note(text,text) from public, anon, authenticated;
grant execute on function public.get_space(text), public.list_wishes(text),
  public.submit_wish(text,text,text,text,boolean,text), public.report_wish(uuid,text),
  public.send_support_note(text,text) to anon, authenticated;
