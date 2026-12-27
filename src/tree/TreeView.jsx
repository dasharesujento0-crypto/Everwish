import { Component, lazy, Suspense } from 'react';
import { useTranslation } from 'react-i18next';
import { gifts } from '../config/site';

const WishingTree = lazy(() => import('./WishingTree'));

function canRun3D() {
  try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; }
}
const has3D = canRun3D();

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
  const flat = <Simple {...props} />;
  if (!has3D) return flat;
  return <Fallback fallback={flat}><Suspense fallback={<div className="scene3d simple"><p>{t('common.loading')}</p></div>}><WishingTree label={t('tree.label')} {...props} /></Suspense></Fallback>;
}
