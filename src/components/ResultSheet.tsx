import { FaTimes } from 'react-icons/fa';
import type { LogEntry } from '../engine/types';
import { useI18n } from '../i18n/context';
import type { Results } from '../state/useResults';
import { ResultNode } from './ResultNode';

interface Props {
  entry: LogEntry;
  results: Results;
  onReference: (id: string) => void;
  onClose: () => void;
}

/** Celular: o resultado inteiro sobe do rodapé, sem sair da tela em que se rolou. */
export function ResultSheet({ entry, results, onReference, onClose }: Props) {
  const { t } = useI18n();
  return (
    <section className="sheet" aria-label={t('results.latest')}>
      <button type="button" className="icon-button sheet-close" aria-label={t('results.dismiss')} title={t('results.dismiss')} onClick={onClose}>
        <FaTimes aria-hidden />
      </button>
      <div className="sheet-body">
        {entry.question && <p className="question">{entry.question}</p>}
        <ResultNode
          node={entry.root}
          lead
          onReference={onReference}
          onFollow={(path, target, from) => results.follow(entry, path, target, from)}
          onReroll={(path) => results.reroll(entry, path)}
        />
      </div>
    </section>
  );
}
