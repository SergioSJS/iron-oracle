import { roots, nodes } from '../engine/data';
import { recipes } from '../engine/recipes';
import { fullNameOf, nameOf } from '../engine/text';
import type { GameMode } from '../engine/types';
import { useI18n } from '../i18n/context';
import { hrefFor } from '../state/useRoute';
import { AskBar } from './AskBar';
import { OracleIcon } from './icons';
import { TableItem } from './OraclePage';
import type { OracleActions } from './OraclePage';

export function CollectionLinks({ game, delve, current }: { game: GameMode; delve: boolean; current?: string }) {
  const { lang, t } = useI18n();
  const list = (isDelve: boolean) => (
    <ul className="collection-links">
      {roots[game].filter((id) => nodes.get(id)!.delve === isDelve).map((id) => (
        <li key={id}>
          <a href={hrefFor({ view: 'oracle', id })} aria-current={current?.startsWith(id) ? 'page' : undefined}>
            <OracleIcon id={id} /> {nameOf(id, lang)}
          </a>
        </li>
      ))}
    </ul>
  );
  return (
    <>
      <h2>{t('home.tables')}</h2>
      {list(false)}
      {game === 'ironsworn' && delve && (
        <>
          <h2>{t('home.delve')}</h2>
          {list(true)}
        </>
      )}
    </>
  );
}

/** O que mais se rola vem maior, no topo. */
const LEAD: Record<GameMode, string[]> = { ironsworn: ['half', 'half'], starforged: ['full', 'half', 'half'] };

interface Props {
  game: GameMode;
  delve: boolean;
  actions: OracleActions;
  question: string;
  onQuestion: (q: string) => void;
}

export function Home({ game, delve, actions, question, onQuestion }: Props) {
  const { lang, t } = useI18n();
  const here = (id: string) => nodes.get(id)?.game === game && (delve || !nodes.get(id)?.delve) && nodes.get(id)?.kind === 'table';
  const favorites = actions.favorites.filter(here);
  const setList = (isDelve: boolean) => (
    <ul className="sets">
      {recipes.filter((r) => r.game === game && !!r.delve === isDelve).map((r, i) => (
        <li key={r.id} className={(isDelve ? ['full'] : LEAD[game])[i]}>
          <button type="button" onClick={() => actions.onRoll(`recipe:${r.id}`)}>
            <span className="badge"><OracleIcon id={`recipe:${r.id}`} /></span> <span>{nameOf(`recipe:${r.id}`, lang)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="home">
      <h1 className="sr-only">{t('nav.oracles')}</h1>
      <AskBar game={game} question={question} onQuestion={onQuestion} onRoll={actions.onRoll} />
      {favorites.length > 0 && (
        <section>
          <h2>{t('home.favorites')}</h2>
          <ul className="table-list">
            {favorites.map((id) => <TableItem key={id} id={id} title={fullNameOf(id, lang)} actions={actions} />)}
          </ul>
        </section>
      )}
      <section>
        <h2>{t('home.sets')}</h2>
        {setList(false)}
      </section>
      {delve && game === 'ironsworn' && (
        <section>
          <h2>{t('home.delve')}</h2>
          {setList(true)}
          <a className="site-link link" href="#/site">{t('delve.title')}</a>
        </section>
      )}
      <nav className="home-tables" aria-label={t('home.tables')}>
        <CollectionLinks game={game} delve={delve} />
      </nav>
    </div>
  );
}
