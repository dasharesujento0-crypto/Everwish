import { useState } from 'react';
import { useTranslation } from 'react-i18next';

export default function CopyLink({ url, label }) {
  const { t } = useTranslation();
  const [done, setDone] = useState(false);
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); setDone(true); } catch { prompt(label, url); }
  };
  return (
    <div className="copy">
      <input readOnly value={url} aria-label={label} onFocus={(e) => e.target.select()} />
      <button type="button" className="btn" onClick={copy}>{t(done ? 'common.copied' : 'common.copy')}</button>
    </div>
  );
}
