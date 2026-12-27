// Treats page. It never handles card or account details and never claims a payment succeeded:
// the creator checks the wallet app and then confirms in the database.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { site, treats, wallets } from '../config/site';
import { api } from '../lib/api';
import { addClaim } from '../lib/claims';
import { errorKey } from '../lib/validation';
import CopyLink from '../components/CopyLink';
import Contact from '../components/Contact';

const icons = Object.fromEntries(treats.map((x) => [x.id, x.icon]));

export default function Support() {
  const { t } = useTranslation();
  const methods = Object.keys(wallets).filter((m) => site.pay[m].qr || site.pay[m].number);
  const [form, setForm] = useState({ treat: 'milktea', qty: 1, custom: '150', method: methods[0] || '', name: '', message: '', reference: '', is_public: true, trap: '' });
  const [wall, setWall] = useState([]);
  const [done, setDone] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => { api.listSupporters().then(setWall).catch(() => {}); }, []);
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const price = treats.find((x) => x.id === form.treat)?.php;
  const amount = price ? price * form.qty : Math.min(100000, Math.max(1, Math.floor(Number(form.custom)) || 1));
  const wallet = site.pay[form.method];

  async function send(e) {
    e.preventDefault();
    if (!form.name.trim() || form.reference.trim().length < 4) return setError('errors.support');
    setBusy(true); setError('');
    try {
      const { qty, custom, ...rest } = form;
      addClaim(await api.submitSupport({ ...rest, amount }));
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
        <form className="card" onSubmit={send}>
          <h2>{t('support.pick')}</h2>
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
              <div className="row">{[1, 3, 5].map((n) => <button type="button" key={n} className="chip" aria-pressed={form.qty === n} onClick={() => set('qty', n)}>× {n}</button>)}</div>
            </fieldset>
          ) : <label>{t('support.amount')}<input type="number" min="1" max="100000" inputMode="numeric" value={form.custom} onChange={(e) => set('custom', e.target.value)} /></label>}

          <h2>{t('support.method')}</h2>
          {!methods.length ? <p className="pay-box">{t('support.soon')}</p> : (
            <>
              <div className="row">{methods.map((m) => <button type="button" key={m} className="chip" aria-pressed={form.method === m} onClick={() => set('method', m)}>{wallets[m]}</button>)}</div>
              <div className="pay-box">
                <p>{t('support.payHint', { amount: '₱' + amount, wallet: wallets[form.method] })}</p>
                {wallet.qr && <img className="qr" src={wallet.qr} alt={`${wallets[form.method]} QR`} />}
                {site.receiver && <p><b>{t('support.receiver', { name: site.receiver })}</b></p>}
                {wallet.number && <CopyLink url={wallet.number} label={wallets[form.method]} />}
                <p className="hint">{t('support.fee')}</p>
              </div>
              <label>{t('support.name')}<input required maxLength={40} value={form.name} onChange={(e) => set('name', e.target.value)} /></label>
              <label>{t('support.message')}<textarea maxLength={2000} value={form.message} onChange={(e) => set('message', e.target.value)} /></label>
              <label>{t('support.reference')}<input required minLength={4} maxLength={40} value={form.reference} onChange={(e) => set('reference', e.target.value)} /><small>{t('support.referenceHelp')}</small></label>
              <label className="check"><input type="checkbox" checked={form.is_public} onChange={(e) => set('is_public', e.target.checked)} />{t('support.public')}</label>
              <input className="trap" tabIndex="-1" autoComplete="off" aria-hidden="true" name="website" value={form.trap} onChange={(e) => set('trap', e.target.value)} />
              {error && <p className="error" role="alert">{t(error)}</p>}
              <button className="btn big wide" disabled={busy}>{t(busy ? 'common.loading' : 'support.send', { amount: '₱' + amount })}</button>
            </>
          )}
          <p className="hint">{t('support.safe')}</p>
        </form>
      )}

      <section className="wall">
        <h2>{t('support.wall')}</h2>
        {!wall.length && <p className="hint">{t('support.wallEmpty')}</p>}
        <ul className="wishes">{wall.map((s, i) => (
          <li key={i}>
            <b><span aria-hidden="true">{icons[s.treat] || '💜'} </span>{s.name}</b>
            {s.message && <p className="wish-text">{s.message}</p>}
            {s.reply && <p className="reply">{t('support.reply')} {s.reply}</p>}
          </li>))}
        </ul>
      </section>
    </div>
  );
}
