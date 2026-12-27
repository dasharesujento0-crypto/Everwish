import { createClient } from '@supabase/supabase-js';

export function createSupabaseApi(url, publishableKey) {
  const sb = createClient(url, publishableKey, { auth: { persistSession: false } });
  const rpc = async (name, args) => {
    const { data, error } = await sb.rpc(name, args);
    if (error) throw error;
    return data;
  };
  return {
    demo: false,
    createTree: (slug, tree) => rpc('create_tree', { p_slug: slug, p_tree: tree }),
    getTree: (slug) => rpc('get_tree', { p_slug: slug }),
    listOrnaments: (slug) => rpc('list_ornaments', { p_slug: slug }),
    submitWish: (slug, w) => rpc('submit_wish', { p_slug: slug, p_name: w.author_name, p_message: w.message, p_kind: w.kind, p_trap: w.trap }),
    ownerWishes: (slug, key) => rpc('owner_wishes', { p_slug: slug, p_key: key }),
    updateTree: (slug, key, tree) => rpc('owner_update_tree', { p_slug: slug, p_key: key, p_tree: tree }),
    deleteWish: (slug, key, id) => rpc('owner_delete_wish', { p_slug: slug, p_key: key, p_wish: id }),
    submitSupport: (s) => rpc('submit_support', { p: s }),
    listSupporters: () => rpc('list_supporters'),
    supportStatus: (claim) => rpc('support_status', { p_claim: claim }),
    deleteTree: (slug, key) => rpc('owner_delete_tree', { p_slug: slug, p_key: key }),
  };
}
