// Remembers, in this browser only, the treats this person told us about.
const KEY = 'everwish-claims';
export const claims = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const write = (list) => { try { localStorage.setItem(KEY, JSON.stringify(list.slice(-10))); } catch { /* blocked */ } };
export const addClaim = (id) => write([...claims(), { id, welcomed: false }]);
export const markWelcomed = (id) => write(claims().map((c) => (c.id === id ? { ...c, welcomed: true } : c)));
export const dropClaim = (id) => write(claims().filter((c) => c.id !== id));
