import { Link } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../lib/api';
import SupporterWelcome from './SupporterWelcome';
import { languages } from '../i18n';
import { setTheme, useTheme } from '../theme';

export default function Layout({ children }) {
  const { t, i18n } = useTranslation();
  const night = useTheme() === 'dark';
  const [canInstall, setCanInstall] = useState(!!window.installPrompt);
  useEffect(() => {
    const on = () => setCanInstall(true);
    addEventListener('can-install', on);
    return () => removeEventListener('can-install', on);
  }, []);
  const install = () => { window.installPrompt?.prompt(); window.installPrompt = null; setCanInstall(false); };
  return (
    <>
      {api.demo && <p className="demo">{t('demo.banner')}</p>}
      <header className="nav">
        <Link to="/" className="logo">Everwish</Link>
        <nav>
          <Link to="/support">{t('nav.support')}</Link>
          <button type="button" className="mode" onClick={() => setTheme(night ? 'light' : 'dark')} aria-label={t(night ? 'nav.light' : 'nav.dark')} title={t(night ? 'nav.light' : 'nav.dark')}>{night ? '☀️' : '🌙'}</button>
          <select aria-label={t('nav.language')} value={i18n.language} onChange={(e) => i18n.changeLanguage(e.target.value)}>
            {Object.entries(languages).map(([code, l]) => <option key={code} value={code}>{l.label}</option>)}
          </select>
        </nav>
      </header>
      <main>{children}</main>
      <footer>
        {canInstall && <button type="button" className="link" onClick={install}>{t('app.install')}</button>}
        <Link to="/support">{t('footer.contact')}</Link>
        <Link to="/privacy">{t('footer.privacy')}</Link>
        <Link to="/terms">{t('footer.terms')}</Link>
      </footer>
      <SupporterWelcome />
    </>
  );
}
