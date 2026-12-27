import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Modal from './Modal';

const KEY = 'everwish-asked';
// True once per visit (until the tab is closed), so it comes back without nagging.
export function shouldAsk() {
  try { if (sessionStorage.getItem(KEY)) return false; sessionStorage.setItem(KEY, '1'); return true; } catch { return false; }
}

export default function SupportPrompt({ onLater }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(true);
  if (!open) return null;
  const close = () => { setOpen(false); onLater?.(); };
  return (
    <Modal title={t('support.title')} onClose={close}>
      <p className="treat-row" aria-hidden="true">🧋 ☕ 🍪</p>
      <p>{t('support.body')}</p>
      <div className="row">
        <button className="btn" onClick={() => navigate('/support')}>{t('support.go')}</button>
        <button className="btn ghost" onClick={close}>{t('support.later')}</button>
      </div>
    </Modal>
  );
}
