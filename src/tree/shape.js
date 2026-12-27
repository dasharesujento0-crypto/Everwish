// One description of the wishing tree, shared by the 3D view, the simple view and the images.
import { gifts } from '../config/site';
export const seeded = (i, salt = 1) => { const x = Math.sin((i + 1) * 12.9898 * salt + salt) * 43758.5453; return x - Math.floor(x); };

const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s];
const norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };

// The wood: a thick twisted trunk made of strands, spreading roots, and limbs that carry the crown.
function grow() {
  const wood = [];
  const add3 = (points, radius, tip) => wood.push({ points, radius, tip });
  for (let k = 0; k < 4; k++) { // four strands twisting around each other
    const a0 = (k / 4) * Math.PI * 2;
    add3([0, 0.3, 0.6, 1.1, 1.6, 2.1, 2.45].map((y, i) => {
      const a = a0 + i * 0.55, r = [0.34, 0.2, 0.14, 0.12, 0.13, 0.16, 0.22][i];
      return [Math.cos(a) * r, y, Math.sin(a) * r];
    }), 0.19, 0.11);
  }
  for (let k = 0; k < 7; k++) { // roots
    const a = (k / 7) * Math.PI * 2 + 0.2, len = 0.75 + seeded(k, 5) * 0.45;
    const at = (d, y, twist) => [Math.cos(a + twist) * d, y, Math.sin(a + twist) * d];
    add3([at(0.12, 0.42, 0), at(0.42, 0.09, 0.1), at(len, 0.02, -0.12)], 0.13, 0.015);
  }
  for (let k = 0; k < 8; k++) { // limbs reaching into the crown
    const a = (k / 8) * Math.PI * 2 + 0.5, reach = 1 + seeded(k, 6) * 0.45;
    const at = (d, y) => [Math.cos(a) * d, y, Math.sin(a) * d];
    add3([at(0.12, 1.95 + (k % 3) * 0.2), at(reach * 0.5, 2.85 + seeded(k, 7) * 0.3), at(reach, 2.9 + seeded(k, 8) * 0.55)], 0.11, 0.025);
  }
  add3([[0, 2.2, 0], [0.12, 3, -0.05], [0, 3.8, 0]], 0.14, 0.03);
  return wood;
}
export const branches = grow();

// Point along a 3-point curve.
export const along = ([a, b, c], t) => a.map((_, i) => (1 - t) ** 2 * a[i] + 2 * (1 - t) * t * b[i] + t * t * c[i]);

// The crown is a group of overlapping round puffs: [x, y, z, radius].
export const puffs = [
  [0, 3.55, 0, 0.95], [0, 4.1, -0.1, 0.62],
  ...Array.from({ length: 7 }, (_, k) => {
    const a = (k / 7) * Math.PI * 2 + 0.35;
    return [Math.cos(a) * 1.22, 3.12 + (k % 3) * 0.17, Math.sin(a) * 1.05, 0.66];
  }),
  ...Array.from({ length: 5 }, (_, k) => {
    const a = (k / 5) * Math.PI * 2 + 1.1;
    return [Math.cos(a) * 0.72, 3.78 + (k % 2) * 0.12, Math.sin(a) * 0.65, 0.55];
  }),
];

// A spot inside a puff, mostly near its surface so the crown looks full but textured.
function inPuff(i, salt, [x, y, z, r], inner = 0.55) {
  const t = seeded(i, salt) * Math.PI * 2, u = seeded(i, salt + 1) * 2 - 1, q = Math.sqrt(1 - u * u);
  const d = r * (inner + (1.05 - inner) * Math.sqrt(seeded(i, salt + 2)));
  return [x + Math.cos(t) * q * d * 1.1, y + u * d * 0.78, z + Math.sin(t) * q * d * 1.1];
}

export const leafData = Array.from({ length: 2600 }, (_, i) => {
  const p = inPuff(i, 21, puffs[i % puffs.length]);
  return {
    p,
    r: [(seeded(i, 25) - 0.5) * 1.6, seeded(i, 26) * 6.3, (seeded(i, 27) - 0.5) * 2.6],
    s: 0.7 + seeded(i, 28) * 0.6,
    top: Math.min(1, Math.max(0, (p[1] - 2.6) / 1.8)), // 0 underneath, 1 at the very top
  };
});

// New Year string lights: drooping loops around the crown, a spiral up the trunk and one round the island.
const loop = (radius, y, swags, droop, turn = 0) => Array.from({ length: 121 }, (_, i) => {
  const a = (i / 120) * Math.PI * 2;
  return [Math.cos(a) * radius, y - droop * Math.abs(Math.sin((a * swags) / 2 + turn)), Math.sin(a) * radius * 0.95];
});
export const strings = [
  loop(2.0, 3.12, 7, 0.34),
  loop(1.76, 3.82, 6, 0.3, 0.8),
  loop(1.08, 4.45, 5, 0.22, 0.3),
  Array.from({ length: 90 }, (_, i) => {
    const t = i / 89, y = 0.2 + t * 2.15, r = y < 0.7 ? 0.64 - (y - 0.2) * 0.44 : 0.42, a = t * Math.PI * 7;
    return [Math.cos(a) * r, y, Math.sin(a) * r];
  }),
  loop(2.38, 0.14, 14, 0.09),
];
// A bulb every few points along each string.
export const lightPoints = strings.flatMap((line, n) => line.filter((_, i) => i % (n === 3 ? 4 : 3) === 1));

// Places to hang tags: the lower edge of the crown, picked far apart so tags stay readable.
function spread(count) {
  const pool = Array.from({ length: 900 }, (_, i) => {
    const a = seeded(i, 50) * Math.PI * 2, r = 0.45 + Math.sqrt(seeded(i, 51)) * 1.4;
    return [Math.cos(a) * r, 2.3 + seeded(i, 52) * 0.6 - (r > 1.4 ? 0.1 : 0), Math.sin(a) * r * 0.95];
  });
  const dist = (a, b) => Math.hypot(a[0] - b[0], (a[1] - b[1]) * 1.3, a[2] - b[2]);
  const picked = [pool.reduce((m, p) => (p[2] > m[2] ? p : m))]; // start at the front
  while (picked.length < count) {
    let best, far = -1;
    for (const p of pool) { const d = Math.min(...picked.map((q) => dist(p, q))); if (d > far) { far = d; best = p; } }
    picked.push(best);
  }
  return picked;
}
export const tagSlots = spread(60);

// Gifts rest on the island in three rings, filling from the front.
export const groundSlots = [[1.05, 7, 0.62], [1.6, 11, 0.46], [2.1, 14, 0.38]].flatMap(([r, n, step], ring) =>
  Array.from({ length: n }, (_, k) => {
    const a = (k % 2 ? 1 : -1) * Math.ceil(k / 2) * step + ring * 0.12;
    return { x: Math.sin(a) * r, z: Math.cos(a) * r, turn: a * 0.4 };
  }));

export const split = (wishes) => ({
  hanging: wishes.filter((w) => gifts[w.kind]?.hang).slice(-tagSlots.length),
  resting: wishes.filter((w) => gifts[w.kind] && !gifts[w.kind].hang).slice(-groundSlots.length),
});
