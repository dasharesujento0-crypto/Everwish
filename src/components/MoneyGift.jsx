// What a friend sees: the owner's wallet numbers. Money is sent in the wallet app, never here.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';
import { wallets } from '../config/site';
import { errorKey } from '../lib/validation';
import CopyLink from './CopyLink';

export default function MoneyGift({ slug, name }) {
  const { t } = useTranslation();
  const [data, setData] = useState(undefined);
  const [method, setMethod] = useState('');
  const [reported, setReported] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    api.getWallets(slug).then((d) => { setData(d); setMethod(Object.keys(wallets).find((m) => d?.[m]) || ''); })
      .catch((e) => { setData(null); setError(errorKey(e)); });
  }, [slug]);
  async function report() {
    if (!confirm(t('money.confirmReport'))) return;
    try { await api.reportTree(slug); setReported(true); } catch (e) { setError(errorKey(e)); }
  }
  if (data === undefined) return <p role="status">{t('common.loading')}</p>;
  return (
    <div>
      {data && (
        <>
          <p className="warn">{t('money.warn', { name })}</p>
          <div className="row">{Object.keys(wallets).filter((m) => data[m]).map((m) => <button type="button" key={m} className="chip" aria-pressed={method === m} onClick={() => setMethod(m)}>{wallets[m]}</button>)}</div>
          <div className="pay-box">
            <p><b>{t('money.account', { name: data.account_name })}</b></p>
            <CopyLink key={method} url={data[method]} label={wallets[method]} />
            <p className="hint">{t('money.how', { wallet: wallets[method] })}</p>
          </div>
        </>
      )}
      {error && <p className="error" role="alert">{t(error)}</p>}
      {reported ? <p className="hint" role="status">{t('money.reported')}</p> : <button type="button" className="link danger" onClick={report}>{t('money.report')}</button>}
    </div>
  );
}
