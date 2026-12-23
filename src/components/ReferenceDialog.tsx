import { referenceFor } from '../engine/text';
import { useI18n } from '../i18n/context';
import { referenceTranslations } from '../i18n/oracleTranslations/references';
import { Dialog } from './Dialog';
import { Markdown } from './RichText';

/** Cartão de leitura de um movimento ou região citado num resultado. */
export function ReferenceDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const { lang, t } = useI18n();
  const ref = referenceFor(id, lang);
  if (!ref) return null;
  return (
    <Dialog title={ref.name} onClose={onClose}>
      <div className="prose">
        <Markdown text={ref.text} />
        {lang === 'pt' && !referenceTranslations[id] && <p className="credits">{t('reference.english')}</p>}
      </div>
    </Dialog>
  );
}
