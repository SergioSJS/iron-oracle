import { FaRegStar, FaStar } from 'react-icons/fa';
import { useI18n } from '../i18n/context';

export function StarButton({ name, on, onToggle }: { name: string; on: boolean; onToggle: () => void }) {
  const { t } = useI18n();
  return (
    <button type="button" className="icon-button star" aria-pressed={on} aria-label={t('table.favorite', { name })} title={t('table.favorite', { name })} onClick={onToggle}>
      {on ? <FaStar aria-hidden /> : <FaRegStar aria-hidden />}
    </button>
  );
}
