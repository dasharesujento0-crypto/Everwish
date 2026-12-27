import { useTranslation } from 'react-i18next';
import { site } from '../config/site';
export default function Legal({ page }) {
  const { t } = useTranslation();
  const count = page === 'privacy' ? 4 : 3;
  return (
    <section className="narrow">
      <h1>{t(`legal.${page}Title`)}</h1>
      {Array.from({ length: count }, (_, i) => <p key={i}>{t(`legal.${page}${i + 1}`)}</p>)}
      {site.contact.email && <p>{t('legal.contact', { email: site.contact.email })}</p>}
    </section>
  );
}
