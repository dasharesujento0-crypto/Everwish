-- For a database you ALREADY set up: allows long messages. Keeps all your data.
-- Supabase > SQL Editor > paste all > Run.
alter table public.trees drop constraint trees_message_check,
  add constraint trees_message_check check (char_length(message) <= 1000);
alter table public.wishes drop constraint wishes_message_check,
  add constraint wishes_message_check check (char_length(message) between 1 and 10000);
alter table public.supporters drop constraint supporters_message_check,
  add constraint supporters_message_check check (char_length(message) <= 2000);
alter table public.supporters drop constraint supporters_reply_check,
  add constraint supporters_reply_check check (char_length(reply) <= 2000);

create or replace function public.submit_wish(p_slug text, p_name text, p_message text, p_kind text, p_trap text default '')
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
