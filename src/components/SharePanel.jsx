import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { drawImage } from '../sharing/drawImage';
import CopyLink from './CopyLink';
import { useTheme } from '../theme';

export default function SharePanel({ tree, wishes }) {
  const { t } = useTranslation();
  const [error, setError] = useState('');
  const night = useTheme() === 'dark';
  const url = `${location.origin}/u/${tree.slug}`;
  const e = encodeURIComponent, text = t('share.text');
  const links = {
    Facebook: `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`,
    WhatsApp: `https://wa.me/?text=${e(text + ' ' + url)}`,
    Telegram: `https://t.me/share/url?url=${e(url)}&text=${e(text)}`,
    X: `https://twitter.com/intent/tweet?url=${e(url)}&text=${e(text)}`,
  };
  const file = (blob, format) => new File([blob], `everwish-${tree.slug}-${format}.png`, { type: 'image/png' });
  // Phones can hand the picture straight to another app (for a story or My Day).
  const canSendPicture = !!navigator.canShare?.({ files: [file(new Blob(), 'story')] });
  function save(blob, format) {
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: file(blob, format).name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }
  const picture = (format) => drawImage(tree, wishes, format, t('share.cta'), night);
  async function download(format) {
    try { save(await picture(format), format); } catch { setError('errors.generic'); }
  }
  async function sendPicture() {
    try {
      const blob = await picture('story');
      try { await navigator.share({ files: [file(blob, 'story')] }); }
      catch (err) { if (err.name !== 'AbortError') save(blob, 'story'); }
    } catch { setError('errors.generic'); }
  }
  return (
    <div>
      <CopyLink url={url} label={t('share.copyLink')} />
      {canSendPicture && <button type="button" className="btn big wide" onClick={sendPicture}>{t('share.picture')}</button>}
      <div className="row">
        {navigator.share && <button type="button" className="btn ghost" onClick={() => navigator.share({ title: 'EVERWISH', text, url }).catch(() => {})}>{t('share.native')}</button>}
        {Object.entries(links).map(([name, href]) => <a key={name} className="btn ghost" href={href} target="_blank" rel="noreferrer">{name}</a>)}
        <button type="button" className="btn ghost" onClick={() => download('story')}>{t('share.story')}</button>
        <button type="button" className="btn ghost" onClick={() => download('square')}>{t('share.square')}</button>
      </div>
      <p className="hint">{t('share.instagram')}</p>
      {error && <p className="error" role="alert">{t(error)}</p>}
    </div>
  );
}
