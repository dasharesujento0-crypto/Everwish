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
    openTree: (code) => rpc('open_tree', { p_code: code }),
    savePreview: (slug, key, image) => rpc('save_preview', { p_slug: slug, p_key: key, p_image: image }),
    listComments: () => rpc('list_comments'),
    postComment: (c) => rpc('post_comment', { p_name: c.name, p_message: c.message, p_trap: c.trap }),
    getWallets: (slug) => rpc('get_wallets', { p_slug: slug }),
    saveWallets: (slug, key, w) => rpc('save_wallets', { p_slug: slug, p_key: key, p_wallets: w }),
    reportTree: (slug) => rpc('report_tree', { p_slug: slug }),
    submitGift: (slug, w) => rpc('submit_gift', { p_slug: slug, p: w }),
    listStickers: (slug) => rpc('list_stickers', { p_slug: slug }),
    ownerExtras: (slug, key) => rpc('owner_extras', { p_slug: slug, p_key: key }),
    deleteTree: (slug, key) => rpc('owner_delete_tree', { p_slug: slug, p_key: key }),
  };
}
