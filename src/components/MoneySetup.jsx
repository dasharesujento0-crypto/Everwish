// The owner adds, changes or removes wallet numbers.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';
import { wallets } from '../config/site';
import { errorKey } from '../lib/validation';

const blank = { gcash: '', maya: '', gotyme: '', account_name: '' };

export default function MoneySetup({ slug, secret, onSaved }) {
  const { t } = useTranslation();
  const [form, setForm] = useState(blank);
  const [savedName, setSavedName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  useEffect(() => {
    api.getWallets(slug).then((d) => {
      if (d) { setForm({ gcash: d.gcash, maya: d.maya, gotyme: d.gotyme, account_name: '' }); setSavedName(d.account_name); }
    }).catch((e) => setError(errorKey(e))).finally(() => setBusy(false));
  }, [slug]);
  async function save(values) {
    setBusy(true); setError('');
    try {
      await api.saveWallets(slug, secret, values);
      onSaved(Boolean(values.gcash || values.maya || values.gotyme));
    } catch (e) { setError(errorKey(e)); setBusy(false); }
  }
  function submit(e) {
    e.preventDefault();
    if (!form.gcash && !form.maya && !form.gotyme) return setError('errors.wallet');
    if (!savedName && !form.account_name.trim()) return setError('errors.wallet');
    save(form);
  }
  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <form className="gift-form" onSubmit={submit}>
      <p className="warn">{t('money.public')}</p>
      {Object.entries(wallets).map(([id, label]) => (
        <label key={id}>{t(id === 'gotyme' ? 'money.accountNumber' : 'money.number', { wallet: label })}
          <input inputMode="numeric" autoComplete="off" maxLength={16} value={form[id]} onChange={(e) => set(id, e.target.value.replace(/\D/g, ''))} />
        </label>
      ))}
      <label>{t('money.name')}<input maxLength={60} value={form.account_name} placeholder={savedName} onChange={(e) => set('account_name', e.target.value)} /><small>{t('money.nameHelp')}</small></label>
      {error && <p className="error" role="alert">{t(error)}</p>}
      <button className="btn" disabled={busy}>{t(busy ? 'common.loading' : 'money.save')}</button>
      {savedName && <button type="button" className="link danger" disabled={busy} onClick={() => save(blank)}>{t('money.remove')}</button>}
    </form>
  );
}
