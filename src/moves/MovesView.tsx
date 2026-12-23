import { useState } from 'react';
import { FaArrowLeft, FaRegStar } from 'react-icons/fa';
import { MadeBy } from '../components/MadeBy';
import { StarButton } from '../components/StarButton';
import type { GameMode, Language } from '../engine/types';
import { useI18n } from '../i18n/context';
import { hrefFor } from '../state/useRoute';
import { CategoryIcon } from './CategoryIcon';
import { CategoryLinks } from './CategoryLinks';
import { FAVORITES, categoriesOf, moveOf, movesOf, plainText } from './content';
import type { Category, Move } from './content';
import { MovePanel } from './MovePanel';
import { searchMoves } from './searchMoves';
import { tint } from '../components/tint';
import { useListFilter } from './useListFilter';
import { useMoveFavorites } from './useMoveFavorites';
import type { MoveFavorites } from './useMoveFavorites';
import { RollDialog } from './RollDialog';
import type { RollAsk } from './RollDialog';
import type { Roller } from './roller';
import './moves.css';

// Módulo à parte: conhece jogo, idioma e rota. Para rolar, pede ao app pelo `roller`.

interface Props {
  game: GameMode;
  delve: boolean;
  /** Id de um movimento ou de uma categoria; vazio mostra a lista toda. */
  id?: string;
  query: string;
  onOpen: () => void;
  roller: Roller;
}

function firstSentence(move: Move, game: GameMode, lang: Language) {
  const text = plainText(move.trigger, game, lang).split('\n')[0];
  const end = text.indexOf('. ');
  return end < 0 ? text : text.slice(0, end + 1);
}

function MoveList({ favorites, moves, game, categories, current, onOpen }: { favorites: MoveFavorites; moves: Move[]; game: GameMode; categories: Category[]; current?: string; onOpen: () => void }) {
  const { lang } = useI18n();
  return (
    <ul className="move-list" data-keep-scroll>
      {moves.map((m) => (
        <li key={m.id}>
          <a className="move-row" style={tint(categories.find((c) => c.id === m.categoryId))} href={hrefFor({ view: 'moves', game, id: m.id })} aria-current={current === m.id ? 'true' : undefined} onClick={onOpen}>
            <strong>{m.title}</strong>
            <small>{firstSentence(m, game, lang)}</small>
          </a>
          <StarButton name={m.title} on={favorites.isFavorite(m.id)} onToggle={() => favorites.toggle(m.id)} />
        </li>
      ))}
    </ul>
  );
}

export default function MovesView({ game, delve, id, query, onOpen, roller }: Props) {
  const { lang, t } = useI18n();
  const categories = categoriesOf(game, delve, lang);
  const [ask, setAsk] = useState<RollAsk | null>(null);
  const favorites = useMoveFavorites(game);
  const hits = query.trim() ? searchMoves(query, game, delve, lang) : null;
  const move = id && !hits ? moveOf(game, id, lang) : undefined;

  // Com um movimento aberto, a lista ao lado continua a que se estava olhando.
  const filter = useListFilter(game, id, lang);
  const current = categories.find((c) => c.id === filter);
  const starred = filter === FAVORITES;
  const heading = starred ? t('home.favorites') : current?.name;
  const visible = movesOf(game, lang).filter((m) => categories.some((c) => c.id === m.categoryId));
  const back = hrefFor({ view: 'moves', game, id: starred ? FAVORITES : current?.id });

  return (
    <div className={move ? 'moves moves-open' : 'moves'}>
      <section className="page moves-list">
        {hits ? (
          <>
            <p className="sr-only" role="status">{t('search.count', { n: hits.length })}</p>
            {hits.length === 0 ? <p className="empty">{t('search.empty', { q: query })}</p> : <MoveList favorites={favorites} moves={hits} game={game} categories={categories} onOpen={onOpen} />}
          </>
        ) : (
          <>
            <h1 id={move ? undefined : 'page-title'} className="sr-only" tabIndex={-1}>{heading ? `${t('nav.moves')}: ${heading}` : t('nav.moves')}</h1>
            {heading
              ? <a className="back" href={hrefFor({ view: 'moves', game })}><FaArrowLeft aria-hidden /> {t('nav.moves')}</a>
              : <nav className="category-grid" aria-label={t('moves.categories')}><CategoryLinks game={game} categories={categories} /></nav>}
            {starred && (
              <section className="move-group">
                <h2 className="favorites-title">{heading}</h2>
                {visible.some((m) => favorites.isFavorite(m.id))
                  ? <MoveList favorites={favorites} moves={visible.filter((m) => favorites.isFavorite(m.id))} game={game} categories={categories} current={move?.id} onOpen={onOpen} />
                  : <p className="empty favorites-empty"><FaRegStar aria-hidden /> <span>{t('favorites.moves')}</span></p>}
              </section>
            )}
            {!starred && (current ? [current] : categories).map((c) => (
              <section key={c.id} className="move-group">
                <h2 className="category-chip" style={tint(c)}><CategoryIcon id={c.id} /> {c.name}</h2>
                <MoveList favorites={favorites} moves={movesOf(game, lang).filter((m) => m.categoryId === c.id)} game={game} categories={categories} current={move?.id} onOpen={onOpen} />
              </section>
            ))}
            {!heading && !move && <MadeBy />}
          </>
        )}
      </section>
      {move && <MovePanel roller={roller} onAsk={(stat) => setAsk({ id: move.id, stat })} favorites={favorites} key={move.id} move={move} game={game} category={categoriesOf(game, true, lang).find((c) => c.id === move.categoryId)!} back={back} />}
      {ask && <RollDialog ask={ask} game={game} character={roller.character} onRoll={roller.onRoll} onClose={() => setAsk(null)} />}
    </div>
  );
}
