// Cloudflare Pages Function: gives each celebration link its own preview title and description,
// because chat apps do not run React. If anything fails, the normal page is served.
export async function onRequestGet({ request, env, params }) {
  const url = new URL(request.url);
  const page = await env.ASSETS.fetch(new URL('/', url));
  const base = env.VITE_SUPABASE_URL, key = env.VITE_SUPABASE_PUBLISHABLE_KEY;
  let title = 'EVERWISH', description = 'Hang a wish. Open it in the new year.';
  try {
    if (base && key && /^[a-z0-9-]{3,30}$/.test(params.slug)) {
      const res = await fetch(`${base}/rest/v1/rpc/get_tree`, {
        method: 'POST',
        headers: { apikey: key, 'content-type': 'application/json' },
        body: JSON.stringify({ p_slug: params.slug }),
      });
      const tree = res.ok ? await res.json() : null;
      if (tree) {
        title = `Leave ${tree.display_name} a wish · EVERWISH`;
        description = tree.message || description;
      }
    }
  } catch { /* keep defaults */ }
  const set = (value) => ({ element: (el) => el.setAttribute('content', value) });
  return new HTMLRewriter()
    .on('title', { element: (el) => el.setInnerContent(title) })
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="og:description"]', set(description))
    .on('meta[name="description"]', set(description))
    .on('meta[property="og:image"]', set(`${url.origin}/og.png`))
    .transform(page);
}
