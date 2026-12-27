// Draws the share pictures on a canvas, entirely in the browser.
// 'link' is the preview photo shown under the link; 'story' is for Instagram.
import { options, daySky } from '../config/site';
import { seeded } from '../tree/shape';
import { drawTree } from '../tree/draw2d';
import { drawQr } from '../lib/qr';

// Waits (a little) for the 3D tree on screen to finish drawing.
async function liveTree() {
  dispatchEvent(new Event('everwish-whole-tree'));
  for (let i = 0; i < 3; i++) await new Promise((r) => requestAnimationFrame(r));
  for (let i = 0; i < 40; i++) {
    const c = document.querySelector('.world-tree canvas[data-ready]');
    if (c?.width && c.height) return c;
    await new Promise((r) => setTimeout(r, 150));
  }
  return null;
}

function wrap(c, text, max) {
  const lines = [''];
  for (const word of text.split(' ')) {
    const next = (lines.at(-1) + ' ' + word).trim();
    if (c.measureText(next).width > max && lines.at(-1)) lines.push(word);
    else lines[lines.length - 1] = next;
  }
  return lines;
}

export async function drawImage(tree, wishes, format, { title, cta, invite }, night = true) {
  await Promise.all([document.fonts.load('80px "Emilys Candy"'), document.fonts.load('80px Sail'), document.fonts.load('700 40px Quicksand')]).catch(() => {});
  const live = await liveTree();
  const story = format === 'story';
  const [W, H] = story ? [1080, 1920] : [1200, 630];
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, H);
  (night ? options.sky : daySky)[tree.sky].forEach((col, i) => sky.addColorStop(i, col));
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  c.fillStyle = '#FEFDF9';
  if (night) for (let i = 0; i < 180; i++) { c.beginPath(); c.arc(seeded(i, 3) * W, seeded(i, 4) * H, seeded(i, 5) * 2 + 0.4, 0, 7); c.fill(); }

  // The tree: a snapshot of the 3D one, or the flat drawing without 3D.
  const box = story ? { x: 80, y: 560, size: 920 } : { x: 0, y: 0, size: 630 };
  if (live) {
    const cut = Math.min(live.width, live.height);
    c.drawImage(live, (live.width - cut) / 2, (live.height - cut) / 2, cut, cut, box.x, box.y, box.size, box.size);
  } else drawTree(c, tree, wishes, box.x + box.size / 2, box.y + box.size * 0.95, box.size * 0.162, night);

  const ink = night ? '#FEFDF9' : '#241857', pink = night ? '#FADCFE' : '#7A2E78';
  c.textAlign = 'center';
  const x = story ? 540 : 885, max = story ? 940 : 560;
  const text = (value, y, size, color, font = 'Quicksand', weight = 700, width = max) => {
    c.font = `${weight} ${size}px "${font}", serif`; c.fillStyle = color;
    const lines = wrap(c, value, width);
    lines.forEach((l, i) => c.fillText(l, x, y + i * size * 1.15, max));
    return y + lines.length * size * 1.15;
  };
  text('Everwish', story ? 240 : 95, story ? 100 : 62, ink, 'Sail', 400);
  text(title, story ? 345 : 170, story ? 58 : 34, ink);
  const after = text(cta, story ? 450 : 270, story ? 72 : 58, pink, 'Emilys Candy', 400, story ? 760 : max);
  // Button-like invitation to make their own tree.
  const by = story ? 1545 : Math.max(after + 10, 460), size = story ? 44 : 28;
  c.font = `700 ${size}px Quicksand, sans-serif`;
  const w = Math.min(max, c.measureText(invite).width + size * 2.2);
  c.fillStyle = pink; c.beginPath(); c.roundRect?.(x - w / 2, by - size * 1.25, w, size * 2, size); c.fill();
  text(invite, by + size * 0.1, size, night ? '#120B33' : '#ffffff');
  text(`${location.host}/u/${tree.slug}`, story ? 1665 : 565, story ? 38 : 24, ink);
  // Stories have no tappable links for most people, so friends can scan this instead.
  if (story) drawQr(c, `${location.origin}/u/${tree.slug}`, 430, 1690, 220);
  return new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('generic'))), 'image/jpeg', 0.82));
}

export const toBase64 = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(r.result.split(',')[1]);
  r.onerror = reject;
  r.readAsDataURL(blob);
});
