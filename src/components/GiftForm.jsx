import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { gifts } from '../config/site';
import { api } from '../lib/api';
import { errorKey } from '../lib/validation';

export default function GiftForm({ slug, onSent }) {
  const { t } = useTranslation();
  const [w, setW] = useState({ author_name: '', message: '', kind: 'tag', trap: '' });
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setW({ ...w, [k]: e.target.value });
  async function send(e) {
    e.preventDefault();
    if (!w.author_name.trim() || !w.message.trim()) return setStatus('errors.invalid');
    setBusy(true); setStatus('');
    try { await api.submitWish(slug, w); onSent(); }
    catch (err) { setStatus(errorKey(err)); setBusy(false); }
  }
  return (
    <form onSubmit={send} className="gift-form">
      <fieldset>
        <legend>{t('wish.kind')}</legend>
        <div className="gift-grid">
          {Object.entries(gifts).map(([k, g]) => (
            <button type="button" key={k} className="gift" aria-pressed={w.kind === k} onClick={() => setW({ ...w, kind: k })}>
              <span aria-hidden="true">{g.icon}</span>{t('gift.' + k)}
            </button>
          ))}
        </div>
        {w.kind === 'money' && <small>{t('wish.moneyNote')}</small>}
      </fieldset>
      <label>{t('wish.name')}<input required maxLength={24} value={w.author_name} onChange={set('author_name')} /></label>
      <label>{t('wish.message')}<textarea required rows={6} maxLength={10000} value={w.message} onChange={set('message')} /><small>{w.message.length}/10000</small></label>
      <input className="trap" tabIndex="-1" autoComplete="off" aria-hidden="true" name="website" value={w.trap} onChange={set('trap')} />
      <button className="btn big" disabled={busy}>{t(busy ? 'common.loading' : 'wish.send')}</button>
      {status && <p className="error" role="alert">{t(status)}</p>}
    </form>
  );
}
