// Once the creator confirms a treat, greet that supporter the next time they are here.
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import Modal from './Modal';
import { api } from '../lib/api';
import { claims, markWelcomed, dropClaim } from '../lib/claims';

export default function SupporterWelcome() {
  const { t } = useTranslation();
  const [hello, setHello] = useState(null);
  useEffect(() => {
    let alive = true;
    async function check() {
      for (const c of claims().filter((x) => !x.welcomed)) {
        try {
          const s = await api.supportStatus(c.id);
          if (!s) dropClaim(c.id);
          else if (s.approved && alive) { markWelcomed(c.id); setHello(s); return; }
        } catch { return; }
      }
    }
    check();
    const timer = setInterval(() => document.hidden || check(), 30000);
    return () => { alive = false; clearInterval(timer); };
  }, []);
  if (!hello) return null;
  return (
    <Modal title={t('support.welcome', { name: hello.name })} onClose={() => setHello(null)}>
      <div className="confetti" aria-hidden="true">{['🎉', '💜', '✨', '🧋', '✨', '💜', '🎉'].map((x, i) => <span key={i} style={{ animationDelay: `${i * 0.12}s` }}>{x}</span>)}</div>
      <p>{t('support.welcomeBody')}</p>
      {hello.reply && <p className="wish-text"><b>{hello.reply}</b></p>}
      <button className="btn" onClick={() => setHello(null)}>{t('common.close')}</button>
    </Modal>
  );
}
