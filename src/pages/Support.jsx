// Treats page. It never handles card or account details and never claims a payment succeeded:
// the creator checks the wallet app and then confirms in the database.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { site, treats, wallets } from '../config/site';
import { api } from '../lib/api';
import { addClaim } from '../lib/claims';
import { errorKey } from '../lib/validation';
import Contact from '../components/Contact';
import Comments from '../components/Comments';
import Checkout from '../components/Checkout';
import Avatar from '../components/Avatar';

const icons = Object.fromEntries(treats.map((x) => [x.id, x.icon]));

// A QR picture is used if it exists: public/gcash-qr, maya-qr or gotyme-qr (.png, .jpg or .jpeg).
function useQrs() {
  const [qrs, setQrs] = useState({});
  useEffect(() => {
    Object.keys(wallets).forEach((m) => {
      const names = site.pay[m].qr ? [site.pay[m].qr] : ['png', 'jpg', 'jpeg'].map((x) => `/${m}-qr.${x}`);
      const attempt = (i) => {
        if (!names[i]) return;
        const img = new Image();
        img.onload = () => setQrs((q) => ({ ...q, [m]: names[i] }));
        img.onerror = () => attempt(i + 1);
        img.src = names[i];
      };
      attempt(0);
    });
  }, []);
  return qrs;
}

export default function Support() {
  const { t } = useTranslation();
  const qrs = useQrs();
  const methods = Object.keys(wallets).filter((m) => qrs[m] || site.pay[m].number);
  const [form, setForm] = useState({ treat: 'milktea', qty: 1, custom: '150', method: 'gcash', name: '', message: '', reference: '', is_public: true, trap: '' });
  const [wall, setWall] = useState([]);
  const [paying, setPaying] = useState(false);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.listSupporters().then(setWall).catch(() => {}); }, []);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const price = treats.find((x) => x.id === form.treat)?.php;
  const amount = price ? price * form.qty : Math.min(100000, Math.max(1, Math.floor(Number(form.custom)) || 1));

  function next(e) {
    e.preventDefault();
    if (!form.name.trim()) return setError('errors.name');
    setError(''); setPaying(true);
  }
  async function send(e, method) {
    e.preventDefault();
    if (form.reference.trim().length < 4) return setError('errors.support');
    setBusy(true); setError('');
    try {
      const { qty, custom, ...rest } = form;
      addClaim(await api.submitSupport({ ...rest, method, amount }));
      setPaying(false);
      setDone(form.name.trim());
      window.scrollTo(0, 0);
    } catch (err) { setError(errorKey(err)); }
    setBusy(false);
  }

  return (
    <div className="support">
      <div className="support-head">
        <h1>{t('support.title')}</h1>
        <p className="lead">{t('support.body')}</p>
        <Contact />
      </div>

      {done ? (
        <section className="card center" role="status">
          <p className="treat-row" aria-hidden="true">💌</p>
          <h2>{t('support.sentTitle', { name: done })}</h2>
          <p>{t('support.sentBody')}</p>
          <button className="btn ghost" onClick={() => { setDone(''); set('reference', ''); }}>{t('support.again')}</button>
        </section>
      ) : (
        <form className="card" onSubmit={next}>
          <h2>{t('checkout.buy', { name: site.receiver })}</h2>
          <div className="treats">
            {[...treats, { id: 'custom', icon: '💜' }].map((x) => (
              <button type="button" key={x.id} className="treat" aria-pressed={form.treat === x.id} onClick={() => set('treat', x.id)}>
                <span aria-hidden="true">{x.icon}</span><b>{t('support.' + x.id)}</b><small>{x.php ? `₱${x.php}` : '₱?'}</small>
              </button>
            ))}
          </div>
          {price ? (
            <fieldset>
              <legend>{t('support.qty')}</legend>
              <div className="row">{[1, 3, 5, 10].map((n) => <button type="button" key={n} className="chip" aria-pressed={form.qty === n} onClick={() => set('qty', n)}>× {n}</button>)}</div>
            </fieldset>
          ) : <label>{t('support.amount')}<input type="number" min="1" max="100000" inputMode="numeric" value={form.custom} onChange={(e) => set('custom', e.target.value)} /></label>}
          <label>{t('support.name')}<input required maxLength={40} value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
          <label>{t('support.message')}<textarea maxLength={200} value={form.message} onChange={(e) => set('message', e.target.value)} /></label>
          <label className="check"><input type="checkbox" checked={form.is_public} onChange={(e) => set('is_public', e.target.checked)} />{t('support.public')}</label>
          <input className="trap" tabIndex="-1" autoComplete="off" aria-hidden="true" name="website" value={form.trap} onChange={(e) => set('trap', e.target.value)} />
          {error && !paying && <p className="error" role="alert">{t(error)}</p>}
          {methods.length
            ? <button className="btn big wide">{t('checkout.support', { amount: '₱' + amount })}</button>
            : <p className="pay-box">{t('support.soon')}</p>}
          <p className="pay-with">{methods.map((m) => <span key={m}>{wallets[m]}</span>)}</p>
        </form>
      )}

      <section className="wall">
        <h2>{t('support.wall')}</h2>
        {!wall.length && <p className="hint">{t('support.wallEmpty')}</p>}
        <ul className="feed">{wall.map((s, i) => (
          <li key={i} className="note">
            <Avatar name={s.name} />
            <div>
              <b>{s.name}</b> <span aria-hidden="true">{icons[s.treat] || '💜'}</span>
              {s.message && <p className="wish-text">{s.message}</p>}
              {s.reply && <p className="reply">{t('support.reply')} {s.reply}</p>}
            </div>
          </li>))}
        </ul>
      </section>

      <Comments />

      {paying && <Checkout amount={amount} methods={methods} qrs={qrs} form={form} set={set} busy={busy} error={error} onSend={send} onClose={() => { setPaying(false); setError(''); }} />}
    </div>
  );
}
