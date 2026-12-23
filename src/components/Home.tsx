import { FaChevronRight, FaDungeon } from 'react-icons/fa';
import { roots, nodes } from '../engine/data';
import { nameOf } from '../engine/text';
import type { GameMode, Language } from '../engine/types';
import { useI18n } from '../i18n/context';
import { hrefFor } from '../state/useRoute';
import { AskBar } from './AskBar';
import { Favorites } from './Favorites';
import { OracleIcon } from './icons';
import { MadeBy } from './MadeBy';
import type { OracleActions } from './OraclePage';
import { SetList } from './SetList';
import { TileLinks } from './TileLinks';
import type { Tile } from './TileLinks';
import { ORACLE_COLOR } from './tint';

const tilesOf = (game: GameMode, delve: boolean, lang: Language, current?: string): Tile[] =>
  roots[game].filter((id) => nodes.get(id)!.delve === delve).map((id) => ({
    href: hrefFor({ view: 'oracle', id }), name: nameOf(id, lang), icon: <OracleIcon id={id} />, color: ORACLE_COLOR[game], current: current === id || current?.startsWith(`${id}/`),
  }));

export function CollectionList({ game, delve, current }: { game: GameMode; delve: boolean; current?: string }) {
  const { lang } = useI18n();
  return <TileLinks tiles={tilesOf(game, delve, lang, current)} />;
}

export function CollectionLinks({ game, delve, current }: { game: GameMode; delve: boolean; current?: string }) {
  const { t } = useI18n();
  return (
    <>
      <h2>{t('home.tables')}</h2>
      <CollectionList game={game} delve={false} current={current} />
      {game === 'ironsworn' && delve && (
        <>
          <h2>{t('home.delve')}</h2>
          <CollectionList game={game} delve current={current} />
        </>
      )}
    </>
  );
}

interface Props {
  game: GameMode;
  delve: boolean;
  actions: OracleActions;
  question: string;
  onQuestion: (q: string) => void;
}

export function Home({ game, delve, actions, question, onQuestion }: Props) {
  const { t } = useI18n();
  return (
    <div className="home">
      <h1 className="sr-only">{t('nav.oracles')}</h1>
      <AskBar game={game} question={question} onQuestion={onQuestion} onRoll={actions.onRoll} />
      <section>
        <h2>{t('home.favorites')}</h2>
        <Favorites game={game} delve={delve} actions={actions} />
      </section>
      <section>
        <h2>{t('home.sets')}</h2>
        <SetList game={game} onRoll={actions.onRoll} />
      </section>
      {delve && game === 'ironsworn' && (
        <section>
          <h2>{t('home.delve')}</h2>
          <SetList game={game} delve onRoll={actions.onRoll} />
          <a className="site-link table-group" href="#/site"><span className="badge"><FaDungeon aria-hidden /></span><span><strong>{t('delve.title')}</strong></span><FaChevronRight aria-hidden className="go" /></a>
        </section>
      )}
      <nav className="home-tables category-grid" aria-label={t('home.tables')}>
        <CollectionLinks game={game} delve={delve} />
      </nav>
      <MadeBy />
    </div>
  );
}
