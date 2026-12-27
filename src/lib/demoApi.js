// DEMO MODE: used only when no Supabase keys are set. Everything stays in this one browser.
import { site } from '../config/site';
const KEY = 'everwish-demo-v2';
let memory = { trees: {} };
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || memory; } catch { return memory; } };
const change = (fn) => { const d = load(); const out = fn(d); memory = d; try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* blocked */ } return out; };
const owned = (d, slug, key) => { const t = d.trees[slug]; if (!t || t.key !== key) throw new Error('bad_key'); return t; };

export const demoApi = {
  demo: true,
  async createTree(slug, tree) {
    return change((d) => {
      if (d.trees[slug]) throw new Error('slug_taken');
      const key = crypto.randomUUID().replaceAll('-', '');
      d.trees[slug] = { ...tree, slug, key, wishes: [] };
      return key;
    });
  },
  async getTree(slug) {
    const t = load().trees[slug];
    if (!t) return null;
    const { key, wishes, wallets, ...rest } = t;
    return { ...rest, has_money: !!wallets, unlock_at: site.demoUnlockAt, server_now: new Date().toISOString() };
  },
  async listOrnaments(slug) { return (load().trees[slug]?.wishes || []).map(({ id, author_name, kind }) => ({ id, author_name, kind })); },
  async submitWish(slug, w) {
    if (w.trap) return;
    change((d) => {
      const t = d.trees[slug];
      if (!t?.accepts_wishes) throw new Error('closed');
      t.wishes.push({ id: crypto.randomUUID(), sticker: w.sticker, amount: w.amount, method: w.method, reference: w.reference, author_name: w.author_name.trim(), message: w.message.trim(), kind: w.kind, created_at: new Date().toISOString() });
    });
  },
  async ownerWishes(slug, key) {
    const open = Date.now() >= Date.parse(site.demoUnlockAt);
    return owned(load(), slug, key).wishes.map((w) => ({ ...w, message: open ? w.message : null }));
  },
  async updateTree(slug, key, tree) { change((d) => Object.assign(owned(d, slug, key), tree)); },
  async deleteWish(slug, key, id) { change((d) => { const t = owned(d, slug, key); t.wishes = t.wishes.filter((w) => w.id !== id); }); },
  async submitSupport(s) {
    const id = crypto.randomUUID();
    if (!s.trap) change((d) => (d.supporters ||= []).push({ ...s, id, approved: false, reply: '', created_at: new Date().toISOString() }));
    return id;
  },
  async listSupporters() { return (load().supporters || []).filter((s) => s.approved && s.is_public).reverse(); },
  async supportStatus(claim) {
    const s = (load().supporters || []).find((x) => x.id === claim);
    return s ? { approved: s.approved, name: s.name, reply: s.reply } : null;
  },
  async openTree(code) { return Object.values(load().trees).find((t) => t.key === code)?.slug || null; },
  async savePreview() {},
  async listComments() { return [...(load().comments || [])].reverse(); },
  async postComment(c) {
    if (!c.trap) change((d) => (d.comments ||= []).push({ name: c.name.trim(), message: c.message.trim(), created_at: new Date().toISOString() }));
  },
  async getWallets(slug) { return load().trees[slug]?.wallets || null; },
  async saveWallets(slug, key, w) {
    change((d) => {
      const t = owned(d, slug, key);
      const name = w.account_name.trim().split(/\s+/).map((p) => p.slice(0, 2) + '•••').join(' ');
      t.wallets = w.gcash || w.maya || w.gotyme ? { ...w, account_name: w.account_name.trim() ? name : t.wallets?.account_name } : undefined;
    });
  },
  async reportTree() {},
  async submitGift(slug, w) { await this.submitWish(slug, w); },
  async listStickers(slug) { return (load().trees[slug]?.wishes || []).map(({ id, sticker }) => ({ id, sticker })); },
  async ownerExtras(slug, key) { return owned(load(), slug, key).wishes.map(({ id, sticker, amount, method, reference }) => ({ id, sticker, amount, method, reference })); },
  async deleteTree(slug, key) { change((d) => { owned(d, slug, key); delete d.trees[slug]; }); },
};
