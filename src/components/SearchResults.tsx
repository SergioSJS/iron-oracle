import { FaChevronRight } from 'react-icons/fa';
import type { SearchHit } from '../engine/search';
import { useI18n } from '../i18n/context';
import { hrefFor } from '../state/useRoute';
import { D10Icon } from './D10Icon';

export function SearchResults({ query, hits, onRoll, onOpen }: { query: string; hits: SearchHit[]; onRoll: (id: string) => void; onOpen: () => void }) {
  const { t } = useI18n();
  return (
    <section className="page">
      <p className="sr-only" role="status">{t('search.count', { n: hits.length })}</p>
      {hits.length === 0 && <p className="empty">{t('search.empty', { q: query })}</p>}
      <ul className="table-list">
        {hits.map((h) => (
          <li key={h.id} className="table-item">
            <div className="table-line">
              <button type="button" className="table-roll" onClick={() => onRoll(h.id)}>
                <span className="badge"><D10Icon /></span>
                <span>{h.title}{(h.row ?? (h.id.startsWith('recipe:') && t('home.sets'))) && <small>{h.row ?? t('home.sets')}</small>}</span>
              </button>
              {!h.id.startsWith('recipe:') && (
                <a className="icon-button" href={hrefFor({ view: 'oracle', id: h.id })} aria-label={`${t('table.show')}: ${h.title}`} title={t('table.show')} onClick={onOpen}>
                  <FaChevronRight aria-hidden />
                </a>
              )}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
