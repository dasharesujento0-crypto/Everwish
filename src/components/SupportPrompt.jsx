import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Modal from './Modal';

const KEY = 'everwish-asked';
// True only the first time on this device, so people are never nagged.
export function shouldAsk() {
  try { if (localStorage.getItem(KEY)) return false; localStorage.setItem(KEY, '1'); return true; } catch { return false; }
}

export default function SupportPrompt() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(true);
  if (!open) return null;
  return (
    <Modal title={t('support.title')} onClose={() => setOpen(false)}>
      <p className="treat-row" aria-hidden="true">🧋 ☕ 🍪</p>
      <p>{t('support.body')}</p>
      <div className="row">
        <button className="btn" onClick={() => navigate('/support')}>{t('support.go')}</button>
        <button className="btn ghost" onClick={() => setOpen(false)}>{t('support.later')}</button>
      </div>
    </Modal>
  );
}
