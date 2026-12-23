import { useEffect } from 'react';
import { FaArrowLeft, FaCheck, FaCheckDouble, FaTimes } from 'react-icons/fa';
import { Markdown } from '../components/RichText';
import { ShareButton } from '../components/ShareButton';
import { StarButton } from '../components/StarButton';
import type { GameMode } from '../engine/types';
import { useI18n } from '../i18n/context';
import { hrefFor } from '../state/useRoute';
import { CategoryIcon } from './CategoryIcon';
import { OUTCOMES, linked, moveOf, movesOf } from './content';
import type { Category, Move, Outcome } from './content';
import { splitRollOption } from './rollOption';
import { tint } from './tint';
import type { MoveFavorites } from './useMoveFavorites';

const GLYPH: Record<Outcome, React.ReactNode> = {
  hit: <FaCheck aria-hidden />,
  strongHit: <FaCheckDouble aria-hidden />,
  weakHit: <FaCheck aria-hidden />,
  miss: <FaTimes aria-hidden />,
};

function Rich({ text, game }: { text: string; game: GameMode }) {
  const { lang } = useI18n();
  return (
    <Markdown
      text={linked(text, game, lang)}
      renderLink={(label, target, key) => target.startsWith('move:') && <a key={key} className="move-ref" href={hrefFor({ view: 'moves', game, id: target.slice(5) })}>{label}</a>}
    />
  );
}

const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

/** O movimento: página inteira no celular, painel ao lado da lista no desktop. */
export function MovePanel({ move, game, category, back, favorites }: { favorites: MoveFavorites; move: Move; game: GameMode; category: Category; back: string }) {
  const { lang, t } = useI18n();
  const english = moveOf(game, move.id, 'en')!.title;
  const first = movesOf(game, lang).find((m) => m.categoryId === move.categoryId)?.id === move.id;
  const outcomes = OUTCOMES.filter((k) => move.outcomes[k]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented && !document.querySelector('dialog[open], .sheet') && !(e.target as HTMLElement).matches('input, textarea, select')) window.location.hash = back;
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [back]);

  return (
    <article className="move" style={tint(category)} aria-labelledby="page-title" data-keep-scroll>
      <div className="move-top">
        <header className="move-head">
          <a className="move-back" href={back} aria-label={t('nav.back')}><FaArrowLeft aria-hidden /></a>
          <div>
            <p><CategoryIcon id={category.id} /> {category.name}{lang !== 'en' && english !== move.title && <span lang="en">{english}</span>}</p>
            <h1 id="page-title" tabIndex={-1}>{move.title}</h1>
            {move.tag && <p className="move-tag">{move.tag}</p>}
          </div>
          <StarButton name={move.title} on={favorites.isFavorite(move.id)} onToggle={() => favorites.toggle(move.id)} />
          <ShareButton title={move.title} />
          <a className="move-close" href={back} aria-label={t('close')} title={t('close')}><FaTimes aria-hidden /></a>
        </header>
        {outcomes.length > 0 && (
          <div className="move-jump" role="group" aria-label={t('moves.jump')}>
            {(['trigger', ...outcomes] as const).map((k) => <button key={k} type="button" onClick={() => jump(`move-${k}`)}>{t(`moves.jump.${k}`)}</button>)}
          </div>
        )}
      </div>

      <div className="move-body">
        <div className="prose" id="move-trigger">
          <Rich text={move.trigger} game={game} />
        </div>
        {move.rollOptions && (
          <ul className="roll-options">
            {move.rollOptions.map((o) => {
              const { approach, stat } = splitRollOption(o);
              return <li key={o}><div><Rich text={approach} game={game} /></div>{stat && <strong className="stat">{stat}</strong>}</li>;
            })}
          </ul>
        )}
        {move.bullets && <div className="prose"><Rich text={move.bullets.map((b) => `- ${b}`).join('\n')} game={game} /></div>}
        {outcomes.map((k) => (
          <section key={k} id={`move-${k}`} className={`outcome outcome-${k}`}>
            <h2>{GLYPH[k]} {t(`moves.${k}`)}</h2>
            <div className="prose"><Rich text={move.outcomes[k]!} game={game} /></div>
          </section>
        ))}
        {move.tables?.map((table, i) => (
          <div key={i} className="move-table">
            <table>
              <thead><tr>{table.headers.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>
                {table.rows.map((row, r) => (
                  <tr key={r}>{row.map((cell, c) => <td key={c} className={/^[\d–\-—+\s]+$/.test(cell) ? 'num' : undefined}><Rich text={cell} game={game} /></td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
        {move.sidebars?.map((s, i) => {
          const body = <div className="prose"><Rich text={s.body} game={game} /></div>;
          // No livro, o primeiro movimento de cada categoria carrega a apresentação dela.
          return first && !s.title
            ? <details key={i} className="move-note"><summary>{t('moves.about', { name: category.name })}</summary>{body}</details>
            : <aside key={i} className="move-note">{s.title && <h2>{s.title}</h2>}{body}</aside>;
        })}
      </div>
    </article>
  );
}
