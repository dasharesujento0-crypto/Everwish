// Dark mode = glowing night tree. Light mode = the same tree in daylight.
import { useSyncExternalStore } from 'react';

let theme;
try { theme = localStorage.getItem('everwish-theme'); } catch { /* blocked */ }
if (theme !== 'dark' && theme !== 'light') theme = matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
document.documentElement.dataset.theme = theme;

const listeners = new Set();
export function setTheme(next) {
  theme = next;
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem('everwish-theme', next); } catch { /* blocked */ }
  listeners.forEach((f) => f());
}
export const useTheme = () => useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => theme);
