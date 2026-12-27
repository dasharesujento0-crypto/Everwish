-- ONLY if you ran the FIRST version's schema.sql, or want to start over.
-- THIS DELETES ALL EVERWISH DATA. Run this, then run schema.sql.
drop table if exists public.reports, public.support_notes, public.supporters, public.rate_events, public.wishes,
  public.comments, public.tree_previews, public.tree_wallets, public.tree_reports,
  public.spaces, public.profiles, public.trees, public.app_settings cascade;
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('limit_spaces','actor_key','hit_limit','get_space','list_wishes',
      'submit_wish','report_wish','send_support_note','get_tree','create_tree','list_ornaments','owner_wishes',
      'owner_update_tree','owner_delete_wish','owner_delete_tree','owner_tree_id',
      'open_tree','submit_gift','list_stickers','owner_extras','get_wallets','save_wallets','report_tree','save_preview','get_preview','post_comment','list_comments',
      'submit_support','list_supporters','support_status')
  loop execute 'drop function ' || f.sig || ' cascade'; end loop;
end $$;
