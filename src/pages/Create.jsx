import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TreeView from '../tree/TreeView';
import World from '../tree/World';
import Customize from '../components/Customize';
import SharePanel from '../components/SharePanel';
import AccessCode from '../components/AccessCode';
import SupportPrompt, { shouldAsk } from '../components/SupportPrompt';
import { api } from '../lib/api';
import { defaultTree } from '../config/site';
import { cleanSlug, slugOk, errorKey } from '../lib/validation';
import { rememberTree } from '../lib/myTrees';

const sample = ['tag', 'ribbon', 'scarf', 'flower', 'present', 'cookie', 'money', 'tag'].map((kind, i) => ({ id: 'p' + i, kind, author_name: ['Mika', 'Jao', 'Bea', 'Kai'][i % 4] }));

// A few unnamed presents so the preview photo looks festive.
const festive = ['present', 'flower', 'present', 'cookie', 'present'].map((kind, i) => ({ id: 'f' + i, kind }));

export default function Create() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [form, setForm] = useState(defaultTree);
  const [slug, setSlug] = useState('');
  const [made, setMade] = useState(null);
  const [ask, setAsk] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function plant(e) {
    e.preventDefault();
    if (!form.display_name.trim()) return setError('errors.name');
    if (!slugOk(slug)) return setError('errors.slug');
    setBusy(true); setError('');
    try {
      const key = await api.createTree(slug, { ...form, display_name: form.display_name.trim(), message: form.message.trim() });
      rememberTree(slug, key);
      setMade({ slug, key, tree: { ...form, slug, display_name: form.display_name.trim(), message: form.message.trim() } });
      window.scrollTo(0, 0);
    } catch (err) { setError(errorKey(err)); }
    setBusy(false);
  }

  if (made) {
    const mine = () => navigate(`/u/${made.slug}/owner#key=${made.key}`);
    return (
      <World key="made" sky={made.tree.sky} className="creating">
        <div className="world-tree"><TreeView tree={made.tree} wishes={festive} /></div>
        <aside className="drawer">
          <h1>{t('made.title')}</h1>
          <h2>{t('made.share')}</h2>
          <SharePanel tree={made.tree} wishes={festive} secret={made.key} />
          <h2>{t('made.secret')}</h2>
          <AccessCode slug={made.slug} secret={made.key} />
          {/* The treat popup appears only after they confirm, so it never hides the code. */}
          <button className="btn big wide" onClick={() => (shouldAsk() ? setAsk(true) : mine())}>{t('made.done')}</button>
          {ask && <SupportPrompt onLater={mine} />}
        </aside>
      </World>
    );
  }
  return (
    <World sky={form.sky} className="creating">
      <div className="world-tree"><TreeView tree={form} wishes={sample} /></div>
      <aside className="drawer">
        <h1>{t('create.title')}</h1>
        <form onSubmit={plant}>
          <label>{t('create.name')}<input required maxLength={40} value={form.display_name} onChange={(e) => setForm({ ...form, display_name: e.target.value })} /></label>
          <label>{t('create.slug')}
            <span className="slug"><span>/u/</span><input required maxLength={30} autoCapitalize="none" value={slug} onChange={(e) => setSlug(cleanSlug(e.target.value))} /></span>
            <small>{t('create.slugHelp')}</small>
          </label>
          <label>{t('create.message')}<textarea maxLength={160} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
          <Customize value={form} onChange={setForm} />
          {error && <p className="error" role="alert">{t(error)}</p>}
          <button className="btn big" disabled={busy}>{t(busy ? 'common.loading' : 'create.go')}</button>
        </form>
      </aside>
    </World>
  );
}
