// Draws the downloadable images on a canvas, entirely in the browser.
import { options, daySky } from '../config/site';
import { seeded } from '../tree/shape';
import { drawTree } from '../tree/draw2d';

export async function drawImage(tree, wishes, format, cta, night = true) {
  await Promise.all([document.fonts.load('80px "Emilys Candy"'), document.fonts.load('80px Sail'), document.fonts.load('40px Quicksand')]).catch(() => {});
  const story = format === 'story';
  const W = 1080, H = story ? 1920 : 1080;
  const canvas = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = canvas.getContext('2d');
  const sky = c.createLinearGradient(0, 0, 0, H);
  (night ? options.sky : daySky)[tree.sky].forEach((col, i) => sky.addColorStop(i, col));
  c.fillStyle = sky; c.fillRect(0, 0, W, H);
  const ink = night ? '#FEFDF9' : '#241857';
  c.fillStyle = '#FEFDF9';
  if (night) for (let i = 0; i < 200; i++) { c.beginPath(); c.arc(seeded(i, 3) * W, seeded(i, 4) * H, seeded(i, 5) * 2.4 + 0.4, 0, 7); c.fill(); }
  c.textAlign = 'center';
  const line = (text, y, size, color, font = 'Quicksand') => { c.font = `${size}px "${font}", serif`; c.fillStyle = color; c.fillText(text, W / 2, y, W - 90); };
  line('Everwish', story ? 180 : 90, story ? 100 : 66, ink, 'Sail');
  line(tree.display_name, story ? 330 : 185, story ? 92 : 64, night ? '#FADCFE' : '#7A2E78', 'Emilys Candy');
  const live = document.querySelector('.world-tree canvas');
  if (!live) line('2027', story ? 420 : 250, story ? 56 : 42, night ? '#FFE6B0' : '#8a4b12', 'Emilys Candy');
  // Use a snapshot of the 3D tree on screen; without 3D, draw the flat version.
  if (live?.width && live.height) {
    const size = story ? 1060 : 660;
    const cut = Math.min(live.width, live.height); // the tree sits in the middle
    c.drawImage(live, (live.width - cut) / 2, (live.height - cut) / 2, cut, cut, (W - size) / 2, story ? 450 : 265, size, size);
  } else drawTree(c, tree, wishes, W / 2, story ? 1470 : 900, story ? 215 : 115, night);
  if (tree.message) line(tree.message.length > 70 ? tree.message.slice(0, 68) + '…' : tree.message, story ? 1570 : 950, story ? 36 : 26, night ? '#C7F3F6' : '#1d4a52');
  line(cta, story ? 1700 : 1000, story ? 56 : 34, night ? '#FADCFE' : '#7A2E78', 'Emilys Candy');
  line(`${location.host}/u/${tree.slug}`, story ? 1785 : 1048, story ? 36 : 26, ink);
  return new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));
}
