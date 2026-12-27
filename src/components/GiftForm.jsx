import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { gifts, wallets } from '../config/site';
import { api } from '../lib/api';
import { errorKey } from '../lib/validation';
import CopyLink from './CopyLink';

const stickers = ['💜', '🥰', '🎉', '🌟', '🧸', '🎂', '🌈', '🍀', '🐱', '🔥'];
const amounts = [20, 50, 100, 500];

export default function GiftForm({ slug, name, hasMoney, onSent }) {
  const { t } = useTranslation();
  const [w, setW] = useState({ author_name: '', message: '', kind: 'tag', sticker: '', trap: '' });
  const [withMoney, setWithMoney] = useState(false);
  const [money, setMoney] = useState({ amount: '50', method: '', reference: '' });
  const [acc, setAcc] = useState(null); // the owner's wallet numbers, fetched only when asked for
  const [status, setStatus] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setW({ ...w, [k]: e.target.value });
  const setM = (k, v) => setMoney((m) => ({ ...m, [k]: v }));
  const methods = Object.keys(wallets).filter((m) => acc?.[m]);
  const method = methods.includes(money.method) ? money.method : methods[0];

  useEffect(() => {
    if (withMoney && !acc) api.getWallets(slug).then(setAcc).catch((e) => setStatus(errorKey(e)));
  }, [withMoney, acc, slug]);

  async function send(e) {
    e.preventDefault();
    if (!w.author_name.trim() || !w.message.trim()) return setStatus('errors.invalid');
    const amount = Math.floor(Number(money.amount));
    if (withMoney && (!method || !(amount >= 1 && amount <= 100000) || money.reference.trim().length < 4)) return setStatus('errors.moneyGift');
    setBusy(true); setStatus('');
    try {
      await api.submitGift(slug, { ...w, ...(withMoney ? { amount, method, reference: money.reference.trim() } : {}) });
      onSent();
    } catch (err) { setStatus(errorKey(err)); setBusy(false); }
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
      <label>{t('wish.message')}<textarea required maxLength={500} value={w.message} onChange={set('message')} /><small>{w.message.length}/500</small></label>
      <fieldset>
        <legend>{t('wish.sticker')}</legend>
        <div className="stickers">{stickers.map((s) => <button type="button" key={s} aria-pressed={w.sticker === s} onClick={() => setW({ ...w, sticker: w.sticker === s ? '' : s })}>{s}</button>)}</div>
      </fieldset>
      {hasMoney && (
        <div className="money-box">
          <label className="check"><input type="checkbox" checked={withMoney} onChange={(e) => setWithMoney(e.target.checked)} />{t('wish.addMoney')}</label>
          {withMoney && acc && (
            <>
              <p className="warn">{t('money.warn', { name })}</p>
              <div className="row">{amounts.map((n) => <button type="button" key={n} className="chip" aria-pressed={Number(money.amount) === n} onClick={() => setM('amount', String(n))}>₱{n}</button>)}</div>
              <label>{t('support.amount')}<input type="number" min="1" max="100000" inputMode="numeric" value={money.amount} onChange={(e) => setM('amount', e.target.value)} /></label>
              <div className="row">{methods.map((m) => <button type="button" key={m} className="chip" aria-pressed={method === m} onClick={() => setM('method', m)}>{wallets[m]}</button>)}</div>
              {method && (
                <>
                  <p><b>{t('money.account', { name: acc.account_name })}</b></p>
                  <CopyLink key={method} url={acc[method]} label={wallets[method]} />
                  <p className="hint">{t('money.how', { wallet: wallets[method] })}</p>
                </>
              )}
              <label>{t('support.reference')}<input maxLength={40} autoComplete="off" value={money.reference} onChange={(e) => setM('reference', e.target.value)} /><small>{t('wish.referenceHelp')}</small></label>
            </>
          )}
        </div>
      )}
      <input className="trap" tabIndex="-1" autoComplete="off" aria-hidden="true" name="website" value={w.trap} onChange={set('trap')} />
      {status && <p className="error" role="alert">{t(status)}</p>}
      <button className="btn big" disabled={busy}>{t(busy ? 'common.loading' : 'wish.send')}</button>
    </form>
  );
}
