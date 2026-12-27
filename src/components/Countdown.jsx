import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

// Counts down using the server's clock, so a wrong phone clock does not matter.
export function useRemaining(tree) {
  const [left, setLeft] = useState(null);
  useEffect(() => {
    if (!tree) return;
    const offset = Date.parse(tree.server_now) - Date.now();
    const tick = () => setLeft(Math.max(0, Date.parse(tree.unlock_at) - Date.now() - offset));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [tree?.unlock_at, tree?.server_now]);
  return left;
}

export default function Countdown({ left }) {
  const { t } = useTranslation();
  if (left === null) return null;
  if (left === 0) return <p className="open-now">{t('count.open')}</p>;
  const s = Math.floor(left / 1000);
  const parts = [['d', Math.floor(s / 86400)], ['h', Math.floor(s / 3600) % 24], ['m', Math.floor(s / 60) % 60], ['s', s % 60]];
  return (
    <div className="countdown" role="timer">
      <p>{t('count.until')}</p>
      <div>{parts.map(([k, n]) => <span key={k}><b>{String(n).padStart(2, '0')}</b>{t('count.' + k)}</span>)}</div>
    </div>
  );
}
