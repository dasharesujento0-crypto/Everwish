// The touches that make the tree look solid: soft shadows, reflections, grass, bark, baubles and name tags.
import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useTranslation } from 'react-i18next';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { puffs, seeded } from './shape';
import { lite } from '../lib/device';

const BLADES = lite ? 500 : 1400;

function paint(size, draw, repeat = [1, 1]) {
  const c = Object.assign(document.createElement('canvas'), { width: size, height: size });
  draw(c.getContext('2d'), size);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...repeat);
  return t;
}
// Ridges run along each branch.
export const barkTexture = () => paint(256, (c, s) => {
  c.fillStyle = '#b9b0a8'; c.fillRect(0, 0, s, s);
  for (let i = 0; i < 900; i++) {
    c.fillStyle = seeded(i, 50) > 0.5 ? '#f4eee6' : '#665c55';
    c.fillRect(seeded(i, 51) * s, seeded(i, 52) * s, 12 + seeded(i, 53) * 50, 1 + seeded(i, 54) * 3);
  }
}, [2, 2]);
// Mottled ground; the island color tints it.
export const groundTexture = () => paint(512, (c, s) => {
  c.fillStyle = '#d8d8d8'; c.fillRect(0, 0, s, s);
  for (let i = 0; i < 5000; i++) {
    const v = Math.floor(130 + seeded(i, 55) * 125);
    c.fillStyle = `rgba(${v},${v},${v},.55)`;
    c.beginPath(); c.arc(seeded(i, 56) * s, seeded(i, 57) * s, 1 + seeded(i, 58) * (i < 120 ? 26 : 4), 0, 7); c.fill();
  }
}, [1.5, 1.5]);

export function Grass({ color }) {
  const ref = useRef();
  useEffect(() => {
    const o = new THREE.Object3D(), c = new THREE.Color();
    for (let i = 0; i < BLADES; i++) {
      const a = seeded(i, 60) * 6.283, r = 0.55 + Math.sqrt(seeded(i, 61)) * 1.9;
      o.position.set(Math.cos(a) * r, 0.03, Math.sin(a) * r);
      o.rotation.set((seeded(i, 62) - 0.5) * 0.6, a, (seeded(i, 63) - 0.5) * 0.6);
      o.scale.setScalar(0.6 + seeded(i, 64) * 0.8); o.updateMatrix();
      ref.current.setMatrixAt(i, o.matrix);
      ref.current.setColorAt(i, c.set(color).multiplyScalar(0.8 + seeded(i, 65) * 0.6));
    }
    ref.current.instanceMatrix.needsUpdate = true; ref.current.instanceColor.needsUpdate = true;
  }, [color]);
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, BLADES]} frustumCulled={false} receiveShadow>
      <coneGeometry args={[0.014, 0.09, 3]} />
      <meshLambertMaterial />
    </instancedMesh>
  );
}

const baubles = puffs.flatMap(([x, y, z, r], i) => [0, 1].map((k) => {
  const n = i * 2 + k, a = seeded(n, 70) * 6.283;
  return [x + Math.cos(a) * r * 1.04, y - r * (0.25 + seeded(n, 71) * 0.45), z + Math.sin(a) * r * 1.04];
})).slice(0, 34);
export function Baubles({ night }) {
  return baubles.map((p, i) => {
    const color = ['#c0392f', '#e0b04a', '#2f4478', '#f3e9d2'][i % 4];
    return (
      <mesh key={i} position={p} castShadow>
        <sphereGeometry args={[0.1, 20, 16]} />
        <meshStandardMaterial color={color} metalness={0.55} roughness={0.18} emissive={color} emissiveIntensity={night ? 0.35 : 0} />
      </mesh>
    );
  });
}

// Gives glossy things something to reflect, and lets everything solid cast a shadow.
export function Studio({ night, wishes, tree }) {
  const { gl, scene } = useThree();
  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl);
    const env = maker.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = env.texture;
    return () => { scene.environment = null; env.dispose(); maker.dispose(); };
  }, [gl, scene]);
  useEffect(() => {
    scene.environmentIntensity = night ? 0.25 : 0.45;
    scene.traverse((m) => { if (m.isMesh && m.material.isMeshStandardMaterial) { m.castShadow = true; m.receiveShadow = true; } });
  }, [scene, night, wishes, tree]);
  return null;
}

// "From Ana": appears when pointing at a gift, or on every gift once zoomed in.
export function NameTag({ name, hover, view, y }) {
  const { t } = useTranslation();
  const ref = useRef();
  const text = t('wish.from', { name });
  const tag = useMemo(() => {
    const c = document.createElement('canvas').getContext('2d');
    c.font = '700 40px Quicksand, sans-serif';
    const w = Math.ceil(c.measureText(text).width) + 56;
    c.canvas.width = w; c.canvas.height = 76;
    c.fillStyle = '#17201cee'; c.beginPath(); c.roundRect?.(0, 0, w, 76, 38); c.fill();
    c.font = '700 40px Quicksand, sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(text, w / 2, 40);
    const map = new THREE.CanvasTexture(c.canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return { map, w: (w / 76) * 0.2 };
  }, [text]);
  useEffect(() => () => tag.map.dispose(), [tag]);
  // Tags keep about the same size on screen however far in you zoom.
  useFrame(() => {
    const k = 1 / Math.max(1, view.current.z);
    ref.current.visible = hover.current || view.current.z > 1.8;
    ref.current.scale.set(tag.w * k, 0.2 * k, 1);
  });
  return (
    <sprite ref={ref} position={[0, y, 0]} renderOrder={10} raycast={() => null} visible={false}>
      <spriteMaterial map={tag.map} depthTest={false} transparent />
    </sprite>
  );
}
