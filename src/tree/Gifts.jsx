// The little 3D objects friends can leave. All built from simple shapes.
import { useEffect, useMemo } from 'react';
import { tagTexture } from './textures';

const M = ({ color, glow = 0.12, ...p }) => <meshStandardMaterial color={color} emissive={color} emissiveIntensity={glow} roughness={0.7} {...p} />;
const Box = ({ at, size, color, rot }) => <mesh position={at} rotation={rot}><boxGeometry args={size} /><M color={color} /></mesh>;
const Ball = ({ at, r, color, scale }) => <mesh position={at} scale={scale}><sphereGeometry args={[r, 14, 10]} /><M color={color} /></mesh>;
const pick = (list, i) => list[i % list.length];
const wraps = ['#E36A7A', '#8FB8E8', '#F3B8E6', '#9BE0CF', '#FFD58A', '#B8AEE3'];

// Hanging gifts: drawn downward from their top at (0,0,0).
function Tag({ name, paper }) {
  const map = useMemo(() => tagTexture(name, paper), [name, paper]);
  useEffect(() => () => map.dispose(), [map]);
  return <mesh position={[0, -0.15, 0]}><planeGeometry args={[0.26, 0.3]} /><meshBasicMaterial map={map} alphaTest={0.5} side={2} /></mesh>;
}
function Ribbon({ i }) {
  const c = pick(['#FF7FA8', '#FF9D6E', '#B99BFF', '#6FD6D0'], i);
  return (
    <group position={[0, -0.1, 0]}>
      {[-1, 1].map((d) => (
        <group key={d}>
          <mesh position={[d * 0.11, 0, 0]} rotation={[0, 0, d * Math.PI / 2]}><coneGeometry args={[0.09, 0.2, 14]} /><M color={c} /></mesh>
          <Box at={[d * 0.06, -0.15, 0]} size={[0.065, 0.24, 0.02]} color={c} rot={[0, 0, d * 0.3]} />
        </group>
      ))}
      <Ball at={[0, 0, 0]} r={0.055} color="#FFE6B0" />
    </group>
  );
}
function Scarf({ i }) {
  const [a, b] = pick([['#D9485F', '#FFF1DC'], ['#4C7FB5', '#CFE6FF'], ['#6D9F71', '#F6E7B0']], i);
  return (
    <group scale={0.82}>
      {[-1, 1].map((d) => (
        <group key={d} position={[d * 0.075, 0, d * 0.012]} rotation={[0, 0, d * 0.13]}>
          {[0, 1, 2, 3, 4].map((n) => <Box key={n} at={[0, -0.05 - n * 0.09, 0]} size={[0.13, 0.09, 0.035]} color={n % 2 ? b : a} />)}
          {[-0.04, 0, 0.04].map((x) => <Box key={x} at={[x, -0.5, 0]} size={[0.02, 0.07, 0.02]} color={b} />)}
        </group>
      ))}
      <Box at={[0, 0, 0]} size={[0.24, 0.08, 0.07]} color={a} />
    </group>
  );
}

// Resting gifts: drawn upward from the ground at (0,0,0).
function Present({ i }) {
  const s = 0.3;
  return (
    <group position={[0, s / 2, 0]}>
      <Box at={[0, 0, 0]} size={[s, s, s]} color={pick(wraps, i)} />
      <Box at={[0, 0, 0]} size={[s * 1.04, s * 1.04, s * 0.16]} color="#FFF3D6" />
      <Box at={[0, 0, 0]} size={[s * 0.16, s * 1.04, s * 1.04]} color="#FFF3D6" />
      {[-1, 1].map((d) => <mesh key={d} position={[d * 0.04, s * 0.58, 0]} rotation={[Math.PI / 2, d * 0.5, 0]}><torusGeometry args={[0.04, 0.012, 6, 14]} /><M color="#FFF3D6" /></mesh>)}
    </group>
  );
}
function Flower({ i }) {
  return (
    <group>
      {[[0, 0.38, 0], [-0.13, 0.28, 0.04], [0.13, 0.3, -0.03]].map(([x, h, z], n) => {
        const c = pick(['#FF8FC7', '#FFD166', '#C7A6FF', '#FF9E8A', '#FFF3FB'], i + n);
        return (
          <group key={n}>
            <mesh position={[x / 2, h / 2, z / 2]} rotation={[z, 0, -x / h]}><cylinderGeometry args={[0.012, 0.012, h, 5]} /><M color="#5FAE7C" /></mesh>
            <group position={[x, h, z]} rotation={[0.55, 0, 0]}>
              {[0, 1, 2, 3, 4].map((k) => <Ball key={k} at={[Math.cos(k * 1.2566) * 0.06, 0, Math.sin(k * 1.2566) * 0.06]} r={0.048} scale={[1, 0.5, 1]} color={c} />)}
              <Ball at={[0, 0.02, 0]} r={0.035} color="#FFE08A" />
            </group>
          </group>
        );
      })}
    </group>
  );
}
function Cookie() {
  return (
    <group position={[0, 0.17, 0]} rotation={[1.25, 0, 0]}>
      <mesh><cylinderGeometry args={[0.18, 0.18, 0.07, 22]} /><M color="#D99B52" /></mesh>
      {[[0, 0], [0.09, 0.05], [-0.08, 0.07], [-0.05, -0.09], [0.08, -0.07]].map(([x, z], n) => <Ball key={n} at={[x, 0.038, z]} r={0.027} color="#4A2A1A" />)}
    </group>
  );
}
function Money() {
  return (
    <group position={[0, 0.2, 0]} rotation={[-0.15, 0, 0]}>
      <Box at={[-0.035, 0.14, -0.012]} size={[0.17, 0.18, 0.008]} color="#8FD19E" rot={[0, 0, 0.14]} />
      <Box at={[0.04, 0.15, -0.022]} size={[0.17, 0.18, 0.008]} color="#B5E3BB" rot={[0, 0, -0.14]} />
      <Box at={[0, 0, 0]} size={[0.25, 0.36, 0.03]} color="#D93A45" />
      <mesh position={[0, 0.02, 0.022]} rotation={[Math.PI / 2, 0, 0]}><cylinderGeometry args={[0.065, 0.065, 0.012, 22]} /><M color="#FFD46B" glow={0.35} /></mesh>
    </group>
  );
}

const models = { tag: Tag, ribbon: Ribbon, scarf: Scarf, present: Present, flower: Flower, cookie: Cookie, money: Money };
export default function Gift({ kind, ...props }) {
  const Model = models[kind] || Present;
  return <Model {...props} />;
}
