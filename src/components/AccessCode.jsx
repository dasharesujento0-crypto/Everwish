import { useTranslation } from 'react-i18next';
import CopyLink from './CopyLink';
import { showCode } from '../lib/code';
import { ownerUrl } from '../lib/myTrees';

export default function AccessCode({ slug, secret }) {
  const { t } = useTranslation();
  return (
    <div className="secret">
      <p>{t('made.warn')}</p>
      <p className="code">{showCode(secret)}</p>
      <CopyLink url={showCode(secret)} label={t('owner.secret')} />
      <p className="hint">{t('made.orLink')}</p>
      <CopyLink url={ownerUrl(slug, secret)} label={t('made.orLink')} />
    </div>
  );
}
