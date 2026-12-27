// Flat drawing of the same tree, used for downloadable images.
import { options, gifts, dayLeaves } from '../config/site';
import { branches, along, lightPoints, leafData, puffs, strings, split, tagSlots, groundSlots } from './shape';

export function drawTree(c, tree, wishes, cx, baseY, s, night) {
  const P = ([x, y]) => [cx + x * s, baseY - (y + 0.55) * s];
  c.lineCap = 'round'; c.strokeStyle = night ? '#7d66a8' : '#8b6038';
  for (const br of branches) {
    const path = br.points.length === 3 ? Array.from({ length: 9 }, (_, i) => along(br.points, i / 8)) : br.points;
    for (let i = 0; i < path.length - 1; i++) {
      c.lineWidth = 2 * s * (br.radius + (br.tip - br.radius) * (i / (path.length - 1)));
      c.beginPath(); c.moveTo(...P(path[i])); c.lineTo(...P(path[i + 1])); c.stroke();
    }
  }
  const leaves = (night ? options.leaves : dayLeaves)[tree.leaves];
  if (leaves) leafData.forEach((l, i) => {
    c.fillStyle = leaves[((i % puffs.length) + (i % 5 === 0 ? 1 : 0)) % leaves.length];
    c.beginPath(); c.ellipse(...P(l.p), s * 0.05 * l.s, s * 0.09 * l.s, l.r[2], 0, 7); c.fill();
  });
  const lights = options.lights[tree.lights];
  c.strokeStyle = night ? '#2c2352' : '#4a3a2a'; c.lineWidth = 2;
  strings.forEach((line) => { c.beginPath(); line.forEach((p, i) => (i ? c.lineTo(...P(p)) : c.moveTo(...P(p)))); c.stroke(); });
  if (night) lightPoints.forEach((p, i) => {
    c.shadowColor = c.fillStyle = lights[i % lights.length]; c.shadowBlur = s * 0.12;
    c.beginPath(); c.arc(...P(p), s * 0.025, 0, 7); c.fill();
  });
  c.shadowBlur = 0;
  c.fillStyle = options.ground[tree.ground];
  c.beginPath(); c.ellipse(cx, baseY - s * 0.5, s * 2.2, s * 0.45, 0, 0, 7); c.fill();
  if (night) { c.strokeStyle = lights[0]; c.lineWidth = 4; c.stroke(); }
  const { hanging, resting } = split(wishes);
  c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
  c.font = `${s * 0.26}px sans-serif`;
  hanging.slice(0, 40).forEach((w, i) => c.fillText(gifts[w.kind].icon, ...P(tagSlots[i])));
  resting.slice(0, 18).forEach((w, i) => c.fillText(gifts[w.kind].icon, cx + groundSlots[i].x * s, baseY - s * 0.55 + groundSlots[i].z * s * 0.18));
  if (tree.butterflies) [[-1.8, 1.6], [1.7, 1.3], [1.5, 4.4]].forEach((p) => c.fillText('🦋', ...P(p)));
  c.textBaseline = 'alphabetic';
}
