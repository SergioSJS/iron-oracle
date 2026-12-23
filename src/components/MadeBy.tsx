import { useI18n } from '../i18n/context';

export function MadeBy() {
  const { t } = useI18n();
  return <p className="made-by"><a href="https://meioorc.com" target="_blank" rel="noopener">{t('madeBy')}</a></p>;
}
