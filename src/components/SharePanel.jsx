// Wide preview photo for link posts, tall picture for stories. With `secret` (the owner's key) the photo is
// also saved, so it appears under the link when it is shared.
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { drawImage, toBase64 } from '../sharing/drawImage';
import { api } from '../lib/api';
import CopyLink from './CopyLink';
import { useTheme } from '../theme';
import { qrUrl } from '../lib/qr';

const sites = { facebook: 'https://www.facebook.com/stories/create', instagram: 'https://www.instagram.com/', whatsapp: 'https://web.whatsapp.com/' };
const apps = { facebook: 'https://www.facebook.com/stories/create', instagram: 'instagram://story-camera', whatsapp: 'whatsapp://' };

export default function SharePanel({ tree, wishes, secret }) {
  const { t } = useTranslation();
  const night = useTheme() === 'dark';
  const [pics, setPics] = useState(null);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState('');
  const url = `${location.origin}/u/${tree.slug}`;
  const name = tree.display_name;
  const invite = secret ? t('share.text') : t('share.textFor', { name });

  useEffect(() => {
    let alive = true, preview, tall;
    (async () => {
      const words = { title: t('tree.title', { name }), cta: secret ? t('share.cta') : t('share.ctaFor', { name }), invite: t('share.invite') };
      const link = await drawImage(tree, wishes, 'link', words, night);
      const story = await drawImage(tree, wishes, 'story', words, night);
      if (secret) await api.savePreview(tree.slug, secret, await toBase64(link)).catch(() => {});
      if (!alive) return;
      preview = URL.createObjectURL(link);
      tall = URL.createObjectURL(story);
      setPics({ preview, tall, story: new File([story], `everwish-${tree.slug}.jpg`, { type: 'image/jpeg' }) });
    })().catch(() => alive && setFailed(true));
    return () => { alive = false; [preview, tall].forEach((u) => u && URL.revokeObjectURL(u)); };
  }, [tree.slug, night, secret]);

  function save() {
    const href = URL.createObjectURL(pics.story);
    const a = Object.assign(document.createElement('a'), { href, download: pics.story.name });
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(href), 5000);
  }
  // A website cannot post a story by itself. The phone's share menu hands the picture to the app,
  // and the person picks Story or Status there.
  const phone = matchMedia('(pointer: coarse)').matches;
  // Browsers inside Messenger, Facebook and Instagram usually cannot pass pictures to apps.
  const inApp = /FBAN|FBAV|FB_IAB|Instagram/i.test(navigator.userAgent);
  // One tap: the picture is saved to the device, then the chosen app or website opens.
  function toStory(site) {
    navigator.clipboard?.writeText(url).catch(() => {});
    if (inApp) return setHint('share.openBrowser');
    save();
    setHint(`share.pick_${site}`);
    if (!phone) return void window.open(sites[site], '_blank', 'noopener');
    setTimeout(() => { location.href = apps[site]; }, 900);
  }
  // Optional on phones: hand the picture straight to an app through the share menu.
  async function sendPicture() {
    try { await navigator.share({ files: [pics.story] }); } catch (err) { if (err.name !== 'AbortError') setHint('share.openBrowser'); }
  }
  const qr = useMemo(() => qrUrl(url), [url]);
  const more = () => navigator.share({ title: 'Everwish', text: invite, url }).catch(() => {});
  const e = encodeURIComponent;
  const ready = pics || failed;
  const out = (label, cls, href) => (ready
    ? <a className={`btn brand ${cls}`} href={href} target="_blank" rel="noreferrer">{label}</a>
    : <button type="button" className={`btn brand ${cls}`} disabled>{label}</button>);

  return (
    <div className="share">
      <div className="preview">{pics ? <img src={pics.preview} alt={t('share.previewAlt')} /> : <p role="status">{t(failed ? 'errors.generic' : 'share.preparing')}</p>}</div>
      <div className="share-buttons two">
        {out('Facebook post', 'fb', `https://www.facebook.com/sharer/sharer.php?u=${e(url)}`)}
        {out('WhatsApp chat', 'wa', `https://wa.me/?text=${e(invite + ' ' + url)}`)}
      </div>
      {(phone || navigator.share) && (
        <div className="share-buttons two">
          {phone && <a className="btn brand fb" href={`fb-messenger://share/?link=${e(url)}`}>Messenger</a>}
          {navigator.share && <button type="button" className="btn ghost" onClick={more}>{t('share.more')}</button>}
        </div>
      )}
      <CopyLink url={url} label={t('share.copyLink')} />
      {inApp && <p className="warn">{t('share.openBrowser')}</p>}
      {pics && (
        <div className="story">
          <img src={pics.tall} alt={t('share.storyAlt')} />
          <div>
            <h3>{t('share.storyTitle')}</h3>
            <p className="hint">{t('share.storyHelp')}</p>
            <button type="button" className="btn brand fb" onClick={() => toStory('facebook')}>Facebook story</button>
            <button type="button" className="btn brand ig" onClick={() => toStory('instagram')}>Instagram story</button>
            <button type="button" className="btn brand wa" onClick={() => toStory('whatsapp')}>WhatsApp status</button>
            <button type="button" className="link" onClick={save}>{t('share.save')}</button>
            {phone && pics && navigator.canShare?.({ files: [pics.story] }) && <button type="button" className="link" onClick={sendPicture}>{t('share.sendPicture')}</button>}
          </div>
        </div>
      )}
      {hint && <p className="warn" role="status">{t(hint)}</p>}
      <div className="qr-box">
        <h3>{t('share.qrTitle')}</h3>
        <img className="qr" src={qr} alt={t('share.qrTitle')} />
        <a className="btn ghost" href={qr} download={`everwish-${tree.slug}-qr.png`}>{t('share.saveQr')}</a>
      </div>
    </div>
  );
}
