import { useTranslation } from 'react-i18next';
import { site } from '../config/site';

export default function Contact() {
  const { t } = useTranslation();
  const { facebook, email, phone } = site.contact;
  return (
    <p className="contact">
      {facebook && <a href={facebook} target="_blank" rel="noreferrer">Facebook</a>}
      {email && <a href={`mailto:${email}`}>{email}</a>}
      {phone && <a href={`tel:${phone}`}>{t('support.phone', { phone })}</a>}
    </p>
  );
}
