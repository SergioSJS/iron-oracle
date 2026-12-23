import { FaTimes } from 'react-icons/fa';
import type { LogEntry } from '../engine/types';
import { useI18n } from '../i18n/context';
import type { Character } from '../state/useCharacter';
import type { Results } from '../state/useResults';
import { ActionResult } from './ActionResult';
import { ResultNode } from './ResultNode';

interface Props {
  entry: LogEntry;
  results: Results;
  character: Character;
  onReference: (id: string) => void;
  onClose: () => void;
}

/** Celular: o resultado inteiro sobe do rodapé, sem sair da tela em que se rolou. */
export function ResultSheet({ entry, results, character, onReference, onClose }: Props) {
  const { t } = useI18n();
  return (
    <section className="sheet" aria-label={t('results.latest')}>
      <button type="button" className="icon-button sheet-close" aria-label={t('results.dismiss')} title={t('results.dismiss')} onClick={onClose}>
        <FaTimes aria-hidden />
      </button>
      <div className="sheet-body">
        {'roll' in entry ? <ActionResult entry={entry} results={results} character={character} latest /> : (
          <>
            {entry.question && <p className="question">{entry.question}</p>}
            <ResultNode
              node={entry.root}
              lead
              onReference={onReference}
              onFollow={(path, target, from) => results.follow(entry, path, target, from)}
              onReroll={(path) => results.reroll(entry, path)}
            />
          </>
        )}
      </div>
    </section>
  );
}
