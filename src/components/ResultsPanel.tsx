import { useState } from 'react';
import { FaDownload, FaPen, FaTrash } from 'react-icons/fa';
import { entryText, toJournal } from '../engine/text';
import type { LogEntry } from '../engine/types';
import { useI18n } from '../i18n/context';
import type { Character } from '../state/useCharacter';
import type { Results } from '../state/useResults';
import { ActionResult } from './ActionResult';
import { CopyButton } from './CopyButton';
import { ResultNode } from './ResultNode';

interface Props {
  results: Results;
  character: Character;
  onReference: (id: string) => void;
}

export function ResultsPanel({ results, character, onReference }: Props) {
  const { lang, t } = useI18n();
  const { entries } = results;

  const [editing, setEditing] = useState<string | null>(null);

  const download = () => {
    const name = entries[0].game === 'ironsworn' ? 'Ironsworn' : 'Starforged';
    const url = URL.createObjectURL(new Blob([toJournal(entries, name, lang)], { type: 'text/markdown' }));
    Object.assign(document.createElement('a'), { href: url, download: `${name.toLowerCase()}-${new Date().toLocaleDateString('sv')}.md` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const render = (entry: LogEntry, lead: boolean) => (
    <article className={lead ? 'result result-latest' : 'result'} key={entry.key} aria-label={lead ? t('results.latest') : undefined}>
      {'roll' in entry ? <ActionResult entry={entry} results={results} character={character} latest={lead} onRemove={() => results.remove(entry)} /> : (
        <>
          {entry.question && <p className="question">{entry.question}</p>}
          <ResultNode
            node={entry.root}
            lead={lead}
            onReference={onReference}
            onFollow={(path, target, from) => results.follow(entry, path, target, from)}
            onReroll={(path) => results.reroll(entry, path)}
            onRemove={(path) => results.remove(entry, path)}
          />
        </>
      )}
      {editing === entry.key ? (
        <textarea
          className="note-input"
          autoFocus
          rows={3}
          defaultValue={entry.note}
          aria-label={t('results.note')}
          placeholder={t('results.note.placeholder')}
          onBlur={(e) => { results.annotate(entry.key, e.target.value); setEditing(null); }}
          onKeyDown={(e) => (e.key === 'Escape' || (e.key === 'Enter' && (e.metaKey || e.ctrlKey))) && e.currentTarget.blur()}
        />
      ) : entry.note && <p className="note">{entry.note}</p>}
      <footer className="result-foot">
        <time dateTime={new Date(entry.at).toISOString()}>
          {new Date(entry.at).toLocaleTimeString(lang === 'pt' ? 'pt-BR' : 'en', { hour: '2-digit', minute: '2-digit' })}
        </time>
        <button type="button" className="icon-button" aria-label={t('results.note')} title={t('results.note')} onClick={() => setEditing(entry.key)}>
          <FaPen aria-hidden />
        </button>
        <CopyButton text={() => entryText(entry, lang)} />
      </footer>
    </article>
  );

  return (
    <section className="results" aria-labelledby="results-title">
      <header className="section-head">
        <h2 id="results-title">{t('results.title')}</h2>
        {entries.length > 0 && (
          <div className="head-actions">
            <CopyButton label={t('results.copyAll')} text={() => [...entries].reverse().map((e) => entryText(e, lang)).join('\n\n')} />
            <button type="button" className="icon-button" aria-label={t('results.export')} title={t('results.export')} onClick={download}><FaDownload aria-hidden /></button>
            <button type="button" className="icon-button" aria-label={t('results.clear')} title={t('results.clear')} onClick={results.clear}><FaTrash aria-hidden /></button>
          </div>
        )}
      </header>
      {results.canUndo && (
        <p className="notice" role="status">
          {t('results.cleared')} <button type="button" className="link" onClick={results.restore}>{t('results.undo')}</button>
        </p>
      )}
      {entries.length === 0 ? (
        !results.canUndo && <p className="empty">{t('results.empty')}</p>
      ) : (
        <>
          {/* Chave por jogada: remonta e anima só quando sai resultado novo. */}
          <div aria-live="polite">{render(entries[0], true)}</div>
          {entries.length > 1 && <h3 className="sub-head">{t('results.earlier')}</h3>}
          {entries.slice(1).map((e) => render(e, false))}
        </>
      )}
    </section>
  );
}
