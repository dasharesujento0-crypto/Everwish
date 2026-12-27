import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import TreeView from '../tree/TreeView';
import World from '../tree/World';
import Customize from '../components/Customize';
import CopyLink from '../components/CopyLink';
import SupportPrompt, { shouldAsk } from '../components/SupportPrompt';
import { api } from '../lib/api';
import { defaultTree } from '../config/site';
import { cleanSlug, slugOk, errorKey } from '../lib/validation';
import { rememberTree, ownerUrl } from '../lib/myTrees';

const sample = ['tag', 'ribbon', 'scarf', 'flower', 'present', 'cookie', 'money', 'tag'].map((kind, i) => ({ id: 'p' + i, kind, author_name: ['Mika', 'Jao', 'Bea', 'Kai'][i % 4] }));

export default function Create() {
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
      setMade({ slug, key });
      window.scrollTo(0, 0);
    } catch (err) { setError(errorKey(err)); }
    setBusy(false);
  }

  if (made) {
    return (
      <section className="narrow">
        <h1>{t('made.title')}</h1>
        <h2>{t('made.share')}</h2>
        <CopyLink url={`${location.origin}/u/${made.slug}`} label={t('made.share')} />
        <div className="secret">
          <h2>{t('made.secret')}</h2>
          <p>{t('made.warn')}</p>
          <CopyLink url={ownerUrl(made.slug, made.key)} label={t('made.secret')} />
        </div>
        {/* The popup appears only after they confirm, so it never hides the secret link. */}
        <button className="btn big" onClick={() => (shouldAsk() ? setAsk(true) : location.assign(`/u/${made.slug}`))}>{t('made.done')}</button>
        <p><Link to={`/u/${made.slug}`}>{t('home.visit')}</Link></p>
        {ask && <SupportPrompt />}
      </section>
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
          <label>{t('create.message')}<textarea maxLength={1000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} /></label>
          <Customize value={form} onChange={setForm} />
          {error && <p className="error" role="alert">{t(error)}</p>}
          <button className="btn big" disabled={busy}>{t(busy ? 'common.loading' : 'create.go')}</button>
        </form>
      </aside>
    </World>
  );
}
