// Step 2 of supporting: pay in your own wallet app, then tell us the reference number.
// This page never moves money and never asks for a PIN, OTP or card.
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { site, wallets } from '../config/site';
import Modal from './Modal';
import CopyLink from './CopyLink';

export default function Checkout({ amount, methods, qrs, form, set, busy, error, onSend, onClose }) {
  const { t } = useTranslation();
  const [big, setBig] = useState(false);
  const method = methods.includes(form.method) ? form.method : methods[0];
  const number = site.pay[method].number, qr = qrs[method], wallet = wallets[method];
  const money = '₱' + amount;
  return (
    <Modal title={t('checkout.title', { name: site.receiver })} onClose={onClose}>
      <p className="total">{money}</p>
      <div className="tabs">{methods.map((m) => <button type="button" key={m} className={`tab ${m}`} aria-pressed={method === m} onClick={() => set('method', m)}>{wallets[m]}</button>)}</div>
      <form className="gift-form" onSubmit={(e) => onSend(e, method)}>
        <h3><span className="num">1</span>{t('checkout.send', { amount: money, wallet })}</h3>
        {qr && (
          <div className="qr-box">
            <button type="button" className="qr-zoom" onClick={() => setBig(!big)} aria-label={t('checkout.zoom')}><img className={big ? 'qr big' : 'qr'} src={qr} alt={`${wallet} QR`} /></button>
            <a className="btn ghost" href={qr} download={`everwish-${method}-qr.${qr.split('.').pop()}`}>{t('checkout.saveQr')}</a>
            <p className="hint">{t('checkout.qrHelp', { wallet })}</p>
          </div>
        )}
        {number && <CopyLink key={method} url={number} label={wallet} />}
        <p className="hint">{t('checkout.check', { name: site.receiver })}</p>
        <h3><span className="num">2</span>{t('checkout.confirm')}</h3>
        <label>{t('support.reference')}<input required minLength={4} maxLength={40} inputMode="numeric" autoComplete="off" value={form.reference} onChange={(e) => set('reference', e.target.value)} /><small>{t('support.referenceHelp')}</small></label>
        {error && <p className="error" role="alert">{t(error)}</p>}
        <button className="btn big" disabled={busy}>{t(busy ? 'common.loading' : 'support.send', { amount: money })}</button>
        <p className="hint">{t('support.safe')}</p>
      </form>
    </Modal>
  );
}
