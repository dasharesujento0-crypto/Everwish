// Remembers, in this browser only, the trees made here and their secret keys.
const K = 'everwish-my-trees';
export const myTrees = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
const write = (v) => { try { localStorage.setItem(K, JSON.stringify(v)); } catch { /* storage blocked */ } };
export const rememberTree = (slug, key) => write({ ...myTrees(), [slug]: key });
export const forgetTree = (slug) => { const all = myTrees(); delete all[slug]; write(all); };
export const ownerUrl = (slug, key) => `${location.origin}/u/${slug}/owner#key=${key}`;
