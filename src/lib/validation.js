import { reservedSlugs } from '../config/site';
export const cleanSlug = (v) => v.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 30);
export const slugOk = (v) => /^[a-z0-9][a-z0-9-]{1,28}[a-z0-9]$/.test(v) && !reservedSlugs.includes(v);
const known = ['rate_limited', 'closed', 'invalid', 'duplicate', 'full', 'slug_taken', 'bad_key', 'wallet', 'blocked'];
export const errorKey = (err) => 'errors.' + (known.find((k) => String(err?.message || err).includes(k)) || 'generic');
