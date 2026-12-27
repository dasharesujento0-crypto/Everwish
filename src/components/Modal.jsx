import { useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';

// The native <dialog> element handles focus and the Escape key for us.
export default function Modal({ title, onClose, children }) {
  const ref = useRef(null);
  const { t } = useTranslation();
  useEffect(() => { if (!ref.current.open) ref.current.showModal(); }, []);
  return (
    <dialog ref={ref} className="modal" aria-label={title} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}>
      <div className="modal-body">
        <button type="button" className="x" onClick={onClose} aria-label={t('common.close')}>×</button>
        <h2>{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
