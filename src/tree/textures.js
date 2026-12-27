// Small pictures drawn in code, so there are no image files to download.
import * as THREE from 'three';

function canvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function tagTexture(name, paper) {
  return canvas(160, 184, (c) => {
    c.fillStyle = paper;
    c.beginPath(); c.moveTo(34, 4); c.lineTo(126, 4); c.lineTo(156, 36); c.lineTo(156, 180); c.lineTo(4, 180); c.lineTo(4, 36); c.closePath(); c.fill();
    c.fillStyle = '#3a2410'; c.beginPath(); c.arc(80, 24, 8, 0, 7); c.fill();
    c.textAlign = 'center'; c.textBaseline = 'middle';
    const words = name.slice(0, 24).split(/\s+/).slice(0, 3);
    c.font = `${words.length > 2 ? 32 : 40}px "Emilys Candy", serif`;
    const gap = words.length > 2 ? 34 : 42;
    words.forEach((w, i) => c.fillText(w, 80, 98 + (i - (words.length - 1) / 2) * gap, 138));
    c.fillStyle = '#B03A4A'; c.beginPath(); c.arc(80, 163, 9, 0, 7); c.fill(); // wax seal
  });
}

export const glowTexture = () => canvas(64, 64, (c) => {
  const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  c.fillStyle = g; c.fillRect(0, 0, 64, 64);
});

export const yearTexture = (year) => canvas(256, 128, (c) => {
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.font = '84px "Emilys Candy", serif'; c.shadowColor = '#FFD58A'; c.shadowBlur = 22; c.fillStyle = '#FFE6B0';
  c.fillText(year, 128, 66);
});
