-- EVERWISH update: access codes, link preview pictures and public comments.
-- Supabase > SQL Editor > paste all > Run. KEEPS your existing trees and wishes.
-- Safe to run more than once. (New project? Run schema.sql first, then this.)

create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 40),
  message text not null check (char_length(message) between 1 and 200),
  hidden boolean not null default false,          -- tick in Table Editor to hide a comment
  created_at timestamptz not null default now()
);
create table if not exists public.tree_previews (
  tree_id uuid primary key references public.trees(id) on delete cascade,
  image text not null check (char_length(image) <= 400000),   -- JPEG as base64
  updated_at timestamptz not null default now()
);
create index if not exists trees_key_hash on public.trees (key_hash);
alter table public.comments enable row level security;
alter table public.tree_previews enable row level security;
revoke all on public.comments, public.tree_previews from anon, authenticated;

-- New trees get a short access code (shown as XXXX-XXXX-XXXX). Old secret links still work.
create or replace function public.create_tree(p_slug text, p_tree jsonb) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_chars constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_bytes bytea := sha256(convert_to(gen_random_uuid()::text || gen_random_uuid()::text, 'UTF8'));
  v_key text := '';
begin
  for i in 0..11 loop v_key := v_key || substr(v_chars, (get_byte(v_bytes, i) & 31) + 1, 1); end loop;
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
  return v_key;
end $$;

-- "I have a code, where is my tree?" Returns null for a wrong code.
create or replace function public.open_tree(p_code text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  perform public.hit_limit('open', public.actor_key(), 30, interval '10 minutes');
  return (select t.slug from public.trees t where t.key_hash = sha256(convert_to(coalesce(p_code, ''), 'UTF8')));
end $$;

create or replace function public.save_preview(p_slug text, p_key text, p_image text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_tree uuid := public.owner_tree_id(p_slug, p_key);
begin
  if p_image is null or left(p_image, 4) <> '/9j/' or p_image !~ '^[A-Za-z0-9+/]+=*$' then raise exception 'invalid'; end if;
  perform public.hit_limit('preview', public.actor_key(), 60, interval '1 hour');
  insert into public.tree_previews (tree_id, image) values (v_tree, p_image)
  on conflict (tree_id) do update set image = excluded.image, updated_at = now();
end $$;

create or replace function public.get_preview(p_slug text) returns text
language sql stable security definer set search_path = '' as $$
  select p.image from public.tree_previews p join public.trees t on t.id = p.tree_id where t.slug = lower(p_slug)
$$;

create or replace function public.post_comment(p_name text, p_message text, p_trap text default '') returns void
language plpgsql security definer set search_path = '' as $$
declare v_name text := btrim(coalesce(p_name, '')); v_msg text := btrim(coalesce(p_message, ''));
begin
  if coalesce(p_trap, '') <> '' then return; end if;
  if char_length(v_name) not between 1 and 40 or char_length(v_msg) not between 1 and 200 then raise exception 'invalid'; end if;
  if exists (select 1 from public.comments c where c.name = v_name and c.message = v_msg) then raise exception 'duplicate'; end if;
  perform public.hit_limit('comment', public.actor_key(), 5, interval '10 minutes');
  insert into public.comments (name, message) values (v_name, v_msg);
end $$;

create or replace function public.list_comments()
returns table (name text, message text, created_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select c.name, c.message, c.created_at from public.comments c where not c.hidden order by c.created_at desc limit 100
$$;

revoke execute on function public.open_tree(text), public.save_preview(text,text,text), public.get_preview(text),
  public.post_comment(text,text,text), public.list_comments() from public, anon, authenticated;
grant execute on function public.open_tree(text), public.save_preview(text,text,text), public.get_preview(text),
  public.post_comment(text,text,text), public.list_comments() to anon, authenticated;

notify pgrst, 'reload schema';
