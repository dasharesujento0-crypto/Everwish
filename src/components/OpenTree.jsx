// Come back to your tree: type the access code, or pick one remembered on this device.
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';
import { readCode } from '../lib/code';
import { errorKey } from '../lib/validation';
import { myTrees } from '../lib/myTrees';

export default function OpenTree() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function open(e) {
    e.preventDefault();
    setBusy(true); setError('');
    try {
      const key = readCode(code);
      const slug = await api.openTree(key);
      if (slug) return navigate(`/u/${slug}/owner#key=${key}`);
      setError('errors.code');
    } catch (err) { setError(errorKey(err)); }
    setBusy(false);
  }
  const mine = Object.entries(myTrees());
  return (
    <>
      <form onSubmit={open} className="gift-form">
        <label>{t('home.code')}<input required autoCapitalize="characters" autoComplete="off" spellCheck="false" placeholder="XXXX-XXXX-XXXX" value={code} onChange={(e) => setCode(e.target.value)} /><small>{t('home.codeHelp')}</small></label>
        {error && <p className="error" role="alert">{t(error)}</p>}
        <button className="btn" disabled={busy}>{t(busy ? 'common.loading' : 'home.open')}</button>
      </form>
      {mine.length > 0 && <h3>{t('home.mine')}</h3>}
      {mine.map(([slug, key]) => (
        <p key={slug} className="row"><b>/u/{slug}</b><Link className="btn ghost" to={`/u/${slug}/owner#key=${key}`}>{t('home.open')}</Link></p>
      ))}
    </>
  );
}
