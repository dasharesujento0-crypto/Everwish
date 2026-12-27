import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { gifts } from '../config/site';
import { useTheme } from '../theme';
import { drawTree } from './draw2d';

function canRun3D() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}
const has3D = canRun3D();
// Start downloading the 3D code right away instead of waiting for the first screen.
const load3D = () => import('./WishingTree');
const WishingTree = lazy(load3D);
if (has3D) load3D().catch(() => {});

// A flat picture of the tree, shown instantly while the 3D one is still loading.
function Poster({ tree }) {
  const ref = useRef();
  const night = useTheme() === 'dark';
  useEffect(() => {
    const c = ref.current.getContext('2d');
    c.clearRect(0, 0, 600, 600);
    drawTree(c, tree, [], 300, 560, 96, night);
  }, [tree, night]);
  return <canvas ref={ref} className="poster" width="600" height="600" aria-hidden="true" />;
}

// For browsers without WebGL: the same gifts as simple buttons.
function Simple({ wishes = [], onSelect }) {
  const { t } = useTranslation();
  return (
    <div className="scene3d simple">
      <p>{t('tree.simple')}</p>
      <div className="row">{wishes.map((w) => <button key={w.id} className="chip" onClick={() => onSelect?.(w)}>{gifts[w.kind]?.icon} {w.author_name}</button>)}</div>
    </div>
  );
}

class Fallback extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

export default function TreeView(props) {
  const { t } = useTranslation();
  const [ready, setReady] = useState(false);
  const [full, setFull] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  // Where the visitor has turned and zoomed to. Shared with the 3D scene.
  const view = useRef({ angle: 0, z: 1, y: 0, touched: false, snap: false });
  const zoom = (factor) => {
    const v = view.current;
    v.z = Math.min(3.5, Math.max(1, v.z * factor));
    const room = (v.z - 1) * 1.1;
    v.y = Math.min(room, Math.max(-room, v.y));
    setZoomed(v.z > 1.01);
  };
  const reset = () => { Object.assign(view.current, { angle: 0, z: 1, y: 0, touched: false }); setZoomed(false); };
  useEffect(() => {
    // Share pictures always show the whole tree.
    const whole = () => { Object.assign(view.current, { z: 1, y: 0, snap: true }); setZoomed(false); };
    const esc = (e) => e.key === 'Escape' && setFull(false);
    addEventListener('everwish-whole-tree', whole); addEventListener('keydown', esc);
    return () => { removeEventListener('everwish-whole-tree', whole); removeEventListener('keydown', esc); };
  }, []);
  const flat = <Simple {...props} />;
  if (!has3D) return flat;
  return (
    <Fallback fallback={flat}>
      <div className={`stage ${full ? 'full' : ''} ${zoomed ? 'zoomed' : ''}`}>
        {!ready && <Poster tree={props.tree} />}
        <Suspense fallback={null}><WishingTree label={t('tree.label')} onReady={() => setReady(true)} view={view} zoom={zoom} reset={reset} {...props} /></Suspense>
        <div className="zoom-bar">
          <button type="button" onClick={() => zoom(1.35)} aria-label={t('tree.zoomIn')} title={t('tree.zoomIn')}>+</button>
          <button type="button" onClick={() => zoom(1 / 1.35)} aria-label={t('tree.zoomOut')} title={t('tree.zoomOut')}>−</button>
          <button type="button" onClick={reset} aria-label={t('tree.reset')} title={t('tree.reset')}>⟲</button>
          <button type="button" onClick={() => setFull(!full)} aria-label={t(full ? 'common.close' : 'tree.full')} title={t(full ? 'common.close' : 'tree.full')}>{full ? '✕' : '⛶'}</button>
        </div>
      </div>
    </Fallback>
  );
}
