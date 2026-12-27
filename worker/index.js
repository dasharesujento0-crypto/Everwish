// Cloudflare Worker: gives each tree link its own preview title and photo, because Facebook and
// WhatsApp do not run React. Everything else is served straight from the built files.
export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const image = url.pathname.match(/^\/og\/([a-z0-9-]{3,30})\.jpg$/);
    if (image) return preview(env, url, image[1]);
    const page = url.pathname.match(/^\/u\/([a-z0-9-]{3,30})(\/owner)?\/?$/);
    if (page) return treePage(request, env, url, page[1]);
    return env.ASSETS.fetch(request);
  },
};

async function rpc(env, url, name, slug) {
  try {
    // Written by the build (see vite.config.js). Only the public key, never a secret one.
    const config = await (await env.ASSETS.fetch(new URL('/everwish-config.json', url))).json();
    if (!config.url || !config.key) return null;
    const res = await fetch(`${config.url}/rest/v1/rpc/${name}`, {
      method: 'POST',
      headers: { apikey: config.key, 'content-type': 'application/json' },
      body: JSON.stringify({ p_slug: slug }),
      signal: AbortSignal.timeout(4000),
    });
    return res.ok ? await res.json() : null;
  } catch { return null; }
}

async function preview(env, url, slug) {
  const data = await rpc(env, url, 'get_preview', slug);
  if (!data) return env.ASSETS.fetch(new URL('/og.png', url));
  const bytes = Uint8Array.from(atob(data), (c) => c.charCodeAt(0));
  return new Response(bytes, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=300', 'x-content-type-options': 'nosniff' } });
}

async function treePage(request, env, url, slug) {
  const [page, tree] = await Promise.all([env.ASSETS.fetch(new URL('/', url)), rpc(env, url, 'get_tree', slug)]);
  if (!tree) return page;
  const title = `Make a wish and give ${tree.display_name} a gift! 🎁`;
  const description = tree.message || 'Open the tree, leave a gift, or make your own.';
  const picture = `${url.origin}/og/${slug}.jpg`;
  const set = (value) => ({ element: (el) => el.setAttribute('content', value) });
  return new HTMLRewriter()
    .on('title', { element: (el) => el.setInnerContent(title) })
    .on('meta[property="og:title"]', set(title))
    .on('meta[property="og:description"]', set(description))
    .on('meta[name="description"]', set(description))
    .on('meta[property="og:image"]', set(picture))
    .on('head', { element: (el) => el.append(`<meta property="og:url" content="${url.origin}/u/${slug}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`, { html: true }) })
    .transform(page);
}
