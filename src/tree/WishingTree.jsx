// The 3D wishing tree. Loaded only when a page needs it.
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { options, dayLeaves } from '../config/site';
import { useTheme } from '../theme';
import { branches, lightPoints, tagSlots, groundSlots, leafData, puffs, strings, split, seeded } from './shape';
import { glowTexture, yearTexture } from './textures';
import Gift from './Gifts';
import { lite } from '../lib/device';
import { barkTexture, groundTexture, Grass, Baubles, Studio, NameTag } from './realism';

const V = (p) => new THREE.Vector3(...p);

// A branch is a tube that gets thinner towards its tip.
function branchGeometry({ points, radius, tip }) {
  const pts = points.map(V);
  const curve = pts.length === 3 ? new THREE.QuadraticBezierCurve3(...pts) : new THREE.CatmullRomCurve3(pts);
  const seg = pts.length === 3 ? 10 : 28, sides = radius > 0.1 ? 10 : 6;
  const geo = new THREE.TubeGeometry(curve, seg, 1, sides, false);
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i <= seg; i++) {
    const center = curve.getPointAt(i / seg), r = radius + (tip - radius) * (i / seg);
    for (let j = 0; j <= sides; j++) {
      const k = i * (sides + 1) + j;
      v.fromBufferAttribute(pos, k).sub(center).multiplyScalar(r).add(center);
      pos.setXYZ(k, v.x, v.y, v.z);
    }
  }
  return geo;
}

// In the dark, veins of light run up the trunk and along the roots.
function Wood({ night, glow }) {
  const geos = useMemo(() => branches.map(branchGeometry), []);
  const bark = useMemo(barkTexture, []);
  const veins = useMemo(() => branches.slice(0, 11).map((b, n) => {
    const curve = b.points.length === 3 ? new THREE.QuadraticBezierCurve3(...b.points.map(V)) : new THREE.CatmullRomCurve3(b.points.map(V));
    const path = new THREE.CatmullRomCurve3(Array.from({ length: 16 }, (_, i) => {
      const t = i / 15, p = curve.getPointAt(t), r = (b.radius + (b.tip - b.radius) * t) * 1.04;
      const out = new THREE.Vector3(p.x, b.points.length === 3 ? 0.3 : 0, p.z).normalize();
      return p.add(out.applyAxisAngle(new THREE.Vector3(0, 1, 0), Math.sin(t * 7 + n) * 0.5).multiplyScalar(r));
    }));
    return new THREE.TubeGeometry(path, 40, 0.012, 4, false);
  }), []);
  return (
    <group>
      {geos.map((g, i) => (
        <mesh key={i} geometry={g}>
          <meshStandardMaterial color={night ? '#7d66a8' : '#9a6c42'} map={bark} bumpMap={bark} bumpScale={2.5} roughness={0.85} emissive={night ? '#3a1f7a' : '#1a0d02'} emissiveIntensity={night ? 0.55 : 0.4} />
        </mesh>
      ))}
      {night && veins.map((g, i) => <mesh key={i} geometry={g}><meshBasicMaterial color={['#9FF3FF', '#C9A6FF', '#8FFFD0'][i % 3]} /></mesh>)}
      {night && <sprite position={[0, 1.2, 0]} scale={[2.4, 3.2, 1]}><spriteMaterial map={glow} color="#7A6BFF" transparent opacity={0.3} blending={THREE.AdditiveBlending} depthWrite={false} /></sprite>}
    </group>
  );
}

// Coloured bulbs on wires. They glow and twinkle at night; by day they are just glass.
function StringLights({ colors, night, glow, still }) {
  const bulbs = useRef(), halos = useRef();
  const palette = colors.length > 1 ? colors : [colors[0], '#FFF6DC'];
  const wires = useMemo(() => strings.map((line) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line.map(V)), line.length, 0.006, 3, false)), []);
  const groups = useMemo(() => [0, 1, 2].map((g) => {
    const list = lightPoints.map((p, i) => ({ p, i })).filter(({ i }) => i % 3 === g);
    return { position: Float32Array.from(list.flatMap(({ p }) => p)), list };
  }), []);
  const tint = useMemo(() => groups.map(({ list }) => Float32Array.from(list.flatMap(({ i }) => new THREE.Color(palette[i % palette.length]).toArray()))), [groups, colors]);
  useEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    lightPoints.forEach((p, i) => {
      o.position.set(...p); o.scale.set(1, 1.35, 1); o.updateMatrix();
      bulbs.current.setMatrixAt(i, o.matrix);
      c.set(palette[i % palette.length]);
      bulbs.current.setColorAt(i, night ? c.lerp(new THREE.Color('#ffffff'), 0.08) : c.multiplyScalar(0.72));
    });
    bulbs.current.instanceMatrix.needsUpdate = true;
    bulbs.current.instanceColor.needsUpdate = true;
  }, [colors, night]);
  useFrame(({ clock }) => {
    if (still || !halos.current) return;
    halos.current.children.forEach((g, n) => { g.material.opacity = 0.6 + 0.4 * Math.sin(clock.elapsedTime * 2.4 + n * 2.1); });
  });
  return (
    <group>
      {wires.map((g, i) => <mesh key={i} geometry={g}><meshBasicMaterial color={night ? '#2c2352' : '#4a3a2a'} /></mesh>)}
      <instancedMesh ref={bulbs} args={[undefined, undefined, lightPoints.length]} frustumCulled={false}>
        <sphereGeometry args={[0.044, 8, 6]} />
        {night ? <meshBasicMaterial key="n" /> : <meshStandardMaterial key="d" metalness={0.5} roughness={0.15} />}
      </instancedMesh>
      {night && (
        <group ref={halos}>
          {groups.map((g, n) => (
            <points key={n + colors.join()} frustumCulled={false}>
              <bufferGeometry>
                <bufferAttribute attach="attributes-position" array={g.position} count={g.list.length} itemSize={3} />
                <bufferAttribute attach="attributes-color" array={tint[n]} count={g.list.length} itemSize={3} />
              </bufferGeometry>
              <pointsMaterial map={glow} vertexColors size={0.42} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
            </points>
          ))}
        </group>
      )}
    </group>
  );
}

const pointer = (on) => { document.body.style.cursor = on ? 'pointer' : ''; };
const click = (fn) => ({
  onClick: (e) => { e.stopPropagation(); if (e.delta < 6) fn(); },
  onPointerOver: (e) => { e.stopPropagation(); pointer(true); },
  onPointerOut: () => pointer(false),
});

const tagged = (hover, fn) => {
  const base = click(fn);
  return { ...base, onPointerOver: (e) => { hover.current = true; base.onPointerOver(e); }, onPointerOut: () => { hover.current = false; base.onPointerOut(); } };
};

// A gift on a string. It turns to face you and swings gently.
function Hanging({ wish, i, paper, onSelect, still, night, view }) {
  const ref = useRef();
  const hover = useRef(false);
  const drop = 0.1 + seeded(i, 13) * 0.45;
  useFrame(({ clock, camera }) => {
    const g = ref.current;
    g.rotation.y = Math.atan2(camera.position.x, camera.position.z) - g.parent.parent.parent.rotation.y;
    if (!still) g.rotation.z = Math.sin(clock.elapsedTime * 1.2 + i) * 0.07;
  });
  return (
    <group position={tagSlots[i]} ref={ref}>
      <mesh position={[0, -drop / 2, 0]}><cylinderGeometry args={[0.005, 0.005, drop, 4]} /><meshBasicMaterial color={night ? '#f3ead8' : '#c8342f'} /></mesh>
      <group position={[0, -drop, 0]} {...tagged(hover, () => onSelect?.(wish))}>
        <NameTag name={wish.author_name} hover={hover} view={view} y={0.2} />
        <Gift kind={wish.kind} i={i} name={wish.author_name} paper={paper} />
      </group>
    </group>
  );
}

function Resting({ wish, i, onSelect, view }) {
  const hover = useRef(false);
  const slot = groundSlots[i];
  return (
    <group position={[slot.x, 0, slot.z]} rotation={[0, slot.turn, 0]} scale={1.1} {...tagged(hover, () => onSelect?.(wish))}>
      <NameTag name={wish.author_name} hover={hover} view={view} y={0.55 + (i % 2) * 0.22} />
      {/* invisible ball makes small gifts easy to tap */}
      <mesh position={[0, 0.2, 0]}><sphereGeometry args={[0.24, 8, 8]} /><meshBasicMaterial transparent opacity={0} depthWrite={false} /></mesh>
      <Gift kind={wish.kind} i={i} />
    </group>
  );
}

function leafShape() {
  const s = new THREE.Shape();
  s.moveTo(0, -0.1); s.quadraticCurveTo(0.095, -0.015, 0, 0.11); s.quadraticCurveTo(-0.095, -0.015, 0, -0.1);
  return s;
}

// Thousands of leaves drawn in one go, so phones can keep up.
function Leaves({ colors, night, glow, still }) {
  const mesh = useRef(), sway = useRef();
  const geo = useMemo(() => {
    const g = new THREE.ShapeGeometry(leafShape(), 4), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, Math.abs(p.getX(i)) * 0.55 - p.getY(i) ** 2 * 1.6); // a folded, curled leaf
    g.computeVertexNormals();
    return g;
  }, []);
  useEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    leafData.forEach((l, i) => {
      o.position.set(...l.p); o.rotation.set(...l.r); o.scale.setScalar(l.s * 1.12); o.updateMatrix();
      mesh.current.setMatrixAt(i, o.matrix);
      // Neighbouring leaves share a puff colour; leaves underneath sit in shade.
      const tone = colors[((i % puffs.length) + (i % 5 === 0 ? 1 : 0)) % colors.length];
      mesh.current.setColorAt(i, c.set(tone).multiplyScalar(0.55 + l.top * 0.45 + seeded(i, 29) * 0.15));
    });
    mesh.current.instanceMatrix.needsUpdate = true;
    mesh.current.instanceColor.needsUpdate = true;
  }, [colors]);
  useFrame(({ clock }) => { if (!still) sway.current.rotation.z = Math.sin(clock.elapsedTime * 0.8) * 0.006; });
  return (
    <group ref={sway}>
      <instancedMesh ref={mesh} args={[geo, undefined, leafData.length]} frustumCulled={false} castShadow>
        <meshLambertMaterial side={THREE.DoubleSide} />
      </instancedMesh>
      {night && puffs.map(([x, y, z, r], i) => (
        <sprite key={i} position={[x, y, z]} scale={r * 2.6}>
          <spriteMaterial map={glow} color={colors[i % colors.length]} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} />
        </sprite>
      ))}
    </group>
  );
}

function wingShape() {
  const s = new THREE.Shape();
  s.moveTo(0, 0.02); s.bezierCurveTo(0.08, 0.2, 0.26, 0.17, 0.2, 0.02);
  s.bezierCurveTo(0.22, -0.11, 0.07, -0.16, 0, -0.03);
  return s;
}

function Butterfly({ n, geo, glow, night, still }) {
  const body = useRef(), left = useRef(), right = useRef();
  const color = (night ? ['#FFB7E8', '#A8F4EA', '#FFD58A', '#C9B6FF', '#A9CBFF'] : ['#F25C9A', '#F2A01F', '#4D86E8', '#9B5CE0', '#F06A4A'])[n % 5];
  const place = (t) => {
    const a = t * (0.22 + (n % 3) * 0.06) + n * 1.9, r = 1.5 + (n % 3) * 0.3;
    return [Math.cos(a) * r, 1 + (n % 4) * 0.75 + Math.sin(t * 0.9 + n) * 0.25, Math.sin(a) * r, a];
  };
  useFrame(({ clock }) => {
    const t = still ? 0 : clock.elapsedTime;
    const [x, y, z, a] = place(t);
    body.current.position.set(x, y, z);
    body.current.rotation.y = -a;
    const flap = still ? 0.5 : Math.abs(Math.sin(t * 9 + n)) * 1.1;
    left.current.rotation.y = flap; right.current.rotation.y = Math.PI - flap;
  });
  return (
    <group ref={body}>
      <group rotation={[0.5, 0, 0]} scale={0.95}>
        {[left, right].map((ref, i) => <mesh key={i} ref={ref} geometry={geo}><meshBasicMaterial color={color} side={THREE.DoubleSide} /></mesh>)}
        <mesh><capsuleGeometry args={[0.014, 0.11, 3, 6]} /><meshBasicMaterial color="#3a2a55" /></mesh>
      </group>
      {night && <sprite scale={0.5}><spriteMaterial map={glow} color={color} blending={THREE.AdditiveBlending} depthWrite={false} transparent opacity={0.35} /></sprite>}
    </group>
  );
}

// Motes of light spiralling up around the trunk.
function Magic({ glow }) {
  const ref = useRef();
  const points = useMemo(() => new Float32Array(90 * 3), []);
  useFrame(({ clock }) => {
    for (let i = 0; i < 90; i++) {
      const t = (clock.elapsedTime * (0.04 + seeded(i, 30) * 0.05) + seeded(i, 31)) % 1;
      const a = seeded(i, 32) * 6.3 + t * 5, r = 0.45 + t * 1.5 * seeded(i, 33);
      points.set([Math.cos(a) * r, t * 4.2, Math.sin(a) * r], i * 3);
    }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" array={points} count={90} itemSize={3} /></bufferGeometry>
      <pointsMaterial map={glow} color="#FFF0C4" size={0.12} transparent blending={THREE.AdditiveBlending} depthWrite={false} />
    </points>
  );
}

// A little floating island with a glowing edge.
function Island({ color, glowColor, night }) {
  const ground = useMemo(groundTexture, []);
  const flowers = useMemo(() => Array.from({ length: 46 }, (_, i) => {
    const a = seeded(i, 40) * 6.3, r = 0.65 + Math.sqrt(seeded(i, 41)) * 1.75;
    return [Math.cos(a) * r, 0.015, Math.sin(a) * r];
  }), []);
  return (
    <group>
      <mesh position={[0, -0.11, 0]}><cylinderGeometry args={[2.5, 2.35, 0.2, 72]} /><meshStandardMaterial color={color} map={ground} bumpMap={ground} bumpScale={3} roughness={1} /></mesh>
      <mesh position={[0, -0.6, 0]} rotation={[Math.PI, 0, 0]}><coneGeometry args={[2.34, 0.8, 24]} /><meshStandardMaterial color={night ? '#3b2a63' : '#9a7350'} roughness={1} flatShading /></mesh>
      {night && <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}><torusGeometry args={[2.5, 0.022, 8, 90]} /><meshBasicMaterial color={glowColor} /></mesh>}
      <mesh position={[0, 0, 0]} scale={[1, 0.18, 1]}><sphereGeometry args={[0.6, 32, 16]} /><meshStandardMaterial color={color} map={ground} roughness={1} /></mesh>
      <Grass color={color} />
      {flowers.map((p, i) => <mesh key={i} position={p}><sphereGeometry args={[0.022, 6, 6]} /><meshBasicMaterial color={(night ? ['#FFF3FB', '#FFB7E8', '#9FF3FF'] : ['#FFFFFF', '#F25C9A', '#FFC531'])[i % 3]} /></mesh>)}
    </group>
  );
}

function Lantern({ position, color, glow, night }) {
  return (
    <group position={position}>
      <mesh scale={[1, 1.2, 1]}><sphereGeometry args={[0.16, 16, 12]} /><meshBasicMaterial color={color} /></mesh>
      {[-0.2, 0.2].map((y) => <mesh key={y} position={[0, y, 0]}><cylinderGeometry args={[0.07, 0.07, 0.05, 12]} /><meshStandardMaterial color="#7a4a20" /></mesh>)}
      {night && <sprite scale={0.9}><spriteMaterial map={glow} color={color} blending={THREE.AdditiveBlending} depthWrite={false} transparent opacity={0.5} /></sprite>}
    </group>
  );
}

function Firework({ n, glow }) {
  const ref = useRef(), mat = useRef();
  const dirs = useMemo(() => Array.from({ length: 70 }, (_, i) => {
    const t = seeded(i, 14 + n) * Math.PI * 2, u = seeded(i, 15 + n) * 2 - 1, q = Math.sqrt(1 - u * u);
    return [Math.cos(t) * q, u, Math.sin(t) * q];
  }), [n]);
  const points = useMemo(() => new Float32Array(dirs.length * 3), [dirs]);
  const colors = ['#FFD58A', '#FFB7E8', '#A8F4EA'];
  useFrame(({ clock }) => {
    const t = (clock.elapsedTime / 3.6 + n * 0.37) % 1;
    const r = (1 - (1 - t) ** 3) * 1.1;
    dirs.forEach((d, i) => points.set([d[0] * r, d[1] * r - t * t * 0.5, d[2] * r], i * 3));
    ref.current.geometry.attributes.position.needsUpdate = true;
    mat.current.opacity = Math.max(0, 1 - t * 1.3);
  });
  return (
    <points ref={ref} position={[[-2.6, 3.9, -2], [2.7, 3.4, -2.2], [1.2, 4.6, -3]][n]} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" array={points} count={dirs.length} itemSize={3} /></bufferGeometry>
      <pointsMaterial ref={mat} map={glow} color={colors[n]} size={0.16} blending={THREE.AdditiveBlending} depthWrite={false} transparent />
    </points>
  );
}

function Snow({ glow }) {
  const ref = useRef();
  const points = useMemo(() => Float32Array.from({ length: 900 }, (_, i) => (i % 3 === 1 ? seeded(i, 16) * 7 : (seeded(i, 16) - 0.5) * 10)), []);
  useFrame((_, dt) => {
    for (let i = 1; i < points.length; i += 3) { points[i] -= Math.min(dt, 0.05) * 0.35; if (points[i] < 0) points[i] = 7; }
    ref.current.geometry.attributes.position.needsUpdate = true;
  });
  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" array={points} count={300} itemSize={3} /></bufferGeometry>
      <pointsMaterial map={glow} color="#ffffff" size={0.07} transparent opacity={0.7} depthWrite={false} />
    </points>
  );
}

function FitCamera({ view, still }) {
  const { size } = useThree();
  const now = useRef({ z: 1, y: 0 });
  useFrame(({ camera }) => {
    const v = view.current, n = now.current, k = still || v.snap ? 1 : 0.18;
    v.snap = false;
    n.z += (v.z - n.z) * k; n.y += (v.y - n.y) * k;
    const aspect = size.width / size.height;
    const d = Math.max(aspect < 1.4 ? 9.4 : 9.7, 6.6 / aspect);
    camera.position.set(0, 2 + n.y + (d * 0.16) / n.z, d / n.z);
    camera.lookAt(0, 2 + n.y, 0);
  });
  return null;
}

// After a few frames the picture is complete: hide the placeholder and allow snapshots.
function Ready({ onReady }) {
  const n = useRef(0);
  useFrame(({ gl }) => {
    if (n.current > 12) return;
    if (++n.current === 12) { gl.domElement.dataset.ready = '1'; onReady?.(); }
  });
  return null;
}

function Scene({ tree, wishes, onSelect, turn, night, still }) {
  const root = useRef();
  const glow = useMemo(glowTexture, []);
  const year = useMemo(() => yearTexture('2027'), []);
  const butterflyWing = useMemo(() => new THREE.ShapeGeometry(wingShape(), 8), []);
  const lights = options.lights[tree.lights];
  const leaves = (night ? options.leaves : dayLeaves)[tree.leaves];
  const { hanging, resting } = split(wishes);
  useFrame(() => {
    // Swings slowly from side to side until someone drags it.
    const sway = still || turn.current.touched ? 0 : Math.sin(performance.now() / 5000) * 0.3;
    root.current.rotation.y = turn.current.angle + sway;
  });
  return (
    <>
      <group ref={root}>
        <Island color={options.ground[tree.ground]} glowColor={lights[0]} night={night} />
        <group>
          <Wood night={night} glow={glow} />
          {leaves && <Leaves key={night ? 'n' : 'd'} colors={leaves} night={night} glow={glow} still={still} />}
          <Baubles night={night} />
          <StringLights colors={lights} night={night} glow={glow} still={still} />
          <group>{hanging.map((w, i) => <Hanging key={w.id} wish={w} i={i} paper={options.paper[tree.paper]} onSelect={onSelect} still={still} night={night} view={turn} />)}</group>
        </group>
        {resting.map((w, i) => <Resting key={w.id} wish={w} i={i} onSelect={onSelect} view={turn} />)}
      </group>
      <Lantern position={[-2.35, 2.1, -0.4]} color="#FF8F6B" glow={glow} night={night} />
      <Lantern position={[2.4, 2.35, -0.6]} color="#FFD58A" glow={glow} night={night} />
      {tree.topper !== 'none' && (
        <sprite position={[0, 5, 0]} scale={tree.topper === 'year' ? [1.2, 0.6, 1] : 0.8}>
          <spriteMaterial map={tree.topper === 'year' ? year : glow} color={tree.topper === 'year' ? (night ? '#ffffff' : '#8a4b12') : (night ? '#FFE6B0' : '#F2A01F')} transparent depthWrite={false} />
        </sprite>
      )}
      {tree.butterflies && [0, 1, 2, 3, 4, 5, 6].map((n) => <Butterfly key={n} n={n} geo={butterflyWing} glow={glow} night={night} still={still} />)}
      {night && !still && <Magic glow={glow} />}
      {night && tree.fireworks && !still && [0, 1, 2].map((n) => <Firework key={n} n={n} glow={glow} />)}
      {tree.snow && !still && <Snow glow={glow} />}
    </>
  );
}

export default function WishingTree({ tree, wishes = [], onSelect, label, onReady, view, zoom, reset }) {
  const night = useTheme() === 'dark';
  const still = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)').matches, []);
  const box = useRef();
  const fingers = useRef(new Map());
  const [fontsReady, setFontsReady] = useState(false);
  const [visible, setVisible] = useState(!document.hidden);
  useEffect(() => {
    // Wait for the font used on the tree, but never more than a moment.
    Promise.race([document.fonts.load('42px "Emilys Candy"'), new Promise((r) => setTimeout(r, 500))])
      .catch(() => {}).finally(() => setFontsReady(true));
    const f = () => setVisible(!document.hidden);
    document.addEventListener('visibilitychange', f);
    return () => { document.removeEventListener('visibilitychange', f); pointer(false); };
  }, []);
  // Wheel and pinch must not scroll the page, so these listeners cannot be passive.
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  useEffect(() => {
    const el = box.current;
    const wheel = (e) => { e.preventDefault(); zoomRef.current(Math.exp(-e.deltaY * 0.0015)); };
    const pinch = (e) => { if (e.touches.length > 1) e.preventDefault(); };
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('touchmove', pinch, { passive: false });
    return () => { el.removeEventListener('wheel', wheel); el.removeEventListener('touchmove', pinch); };
  }, []);
  // One finger turns (and moves up or down when zoomed in); two fingers zoom.
  const move = (e) => {
    const map = fingers.current, last = map.get(e.pointerId);
    if (!last) return;
    const next = [e.clientX, e.clientY];
    const other = [...map].find(([id]) => id !== e.pointerId)?.[1];
    map.set(e.pointerId, next);
    const v = view.current;
    v.touched = true;
    if (other) {
      const before = Math.hypot(last[0] - other[0], last[1] - other[1]);
      if (before > 0) zoom(Math.hypot(next[0] - other[0], next[1] - other[1]) / before);
      return;
    }
    v.angle += (next[0] - last[0]) * 0.008 / Math.sqrt(v.z);
    if (v.z > 1.01) { v.y += (next[1] - last[1]) * 0.008 / v.z; zoom(1); }
  };
  const lift = (e) => fingers.current.delete(e.pointerId);
  return (
    <div ref={box} className="scene3d" role="img" aria-label={label}
      onPointerDown={(e) => fingers.current.set(e.pointerId, [e.clientX, e.clientY])} onPointerMove={move}
      onPointerUp={lift} onPointerLeave={lift} onPointerCancel={lift} onDoubleClick={() => (view.current.z > 1.01 ? reset() : zoom(2))}>
      {fontsReady && (
        <Canvas shadows={lite ? false : 'soft'} camera={{ fov: 42 }} dpr={[1, lite ? 1.25 : 1.5]} gl={{ preserveDrawingBuffer: true }} frameloop={visible ? 'always' : 'never'}>
          <Ready onReady={onReady} />
          <FitCamera view={view} still={still} />
          <hemisphereLight args={night ? ['#b9a8ff', '#2a1a4a', 1.3] : ['#ffffff', '#8a9a70', 1.3]} />
          <directionalLight position={[3.5, 7, 4]} intensity={night ? 1.3 : 2.1} castShadow shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004} shadow-normalBias={0.03}
            shadow-camera-left={-4} shadow-camera-right={4} shadow-camera-top={6} shadow-camera-bottom={-3} />
          <Studio night={night} wishes={wishes} tree={tree} />
          {night && <pointLight position={[0, 1.2, 1.6]} color={options.lights[tree.lights][0]} intensity={5} />}
          <Scene tree={tree} wishes={wishes} onSelect={onSelect} turn={view} night={night} still={still} />
        </Canvas>
      )}
    </div>
  );
}
