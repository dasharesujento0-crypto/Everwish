// A public comment board: anyone can write, everyone can read.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';
import { errorKey } from '../lib/validation';
import Avatar from './Avatar';

const empty = { name: '', message: '', trap: '' };
const faces = ['💜', '✨', '🎄', '🥰', '🎁', '🎉'];

function ago(date, lang) {
  const sec = (new Date(date) - Date.now()) / 1000;
  const [unit, size] = [['day', 86400], ['hour', 3600], ['minute', 60]].find(([, s]) => Math.abs(sec) >= s) || ['second', 1];
  return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' }).format(Math.round(sec / size), unit);
}

export default function Comments() {
  const { t, i18n } = useTranslation();
  const [list, setList] = useState([]);
  const [shown, setShown] = useState(9);
  const [form, setForm] = useState(empty);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const load = () => api.listComments().then(setList).catch(() => {});
  useEffect(() => { load(); }, []);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  async function post(e) {
    e.preventDefault();
    if (!form.name.trim() || !form.message.trim()) return setError('errors.invalid');
    setBusy(true); setError('');
    try { await api.postComment(form); setForm({ ...empty, name: form.name }); await load(); } catch (err) { setError(errorKey(err)); }
    setBusy(false);
  }
  return (
    <section className="comments">
      <h2>{t('comments.title')} {list.length > 0 && <span className="badge">{list.length}</span>}</h2>
      <form className="composer" onSubmit={post}>
        <input required maxLength={40} aria-label={t('support.name')} placeholder={t('support.name')} value={form.name} onChange={set('name')} />
        <textarea required maxLength={200} aria-label={t('comments.message')} placeholder={t('comments.message')} value={form.message} onChange={set('message')} />
        <input className="trap" tabIndex="-1" autoComplete="off" aria-hidden="true" name="website" value={form.trap} onChange={set('trap')} />
        <div className="composer-bar">
          <div className="faces">{faces.map((f) => <button type="button" key={f} onClick={() => setForm((v) => ({ ...v, message: (v.message + f).slice(0, 200) }))}>{f}</button>)}</div>
          <small>{form.message.length}/200</small>
          <button className="btn" disabled={busy}>{t(busy ? 'common.loading' : 'comments.post')}</button>
        </div>
        {error && <p className="error" role="alert">{t(error)}</p>}
      </form>
      {!list.length && <p className="hint">{t('comments.empty')}</p>}
      <ul className="feed grid">{list.slice(0, shown).map((c, i) => (
        <li key={c.created_at + i} className="note">
          <Avatar name={c.name} />
          <div>
            <b>{c.name}</b><small className="when">{ago(c.created_at, i18n.language)}</small>
            <p className="wish-text">{c.message}</p>
          </div>
        </li>))}
      </ul>
      {list.length > shown && <button type="button" className="btn ghost" onClick={() => setShown(shown + 9)}>{t('comments.more')}</button>}
    </section>
  );
}
