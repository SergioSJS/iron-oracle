import { useEffect, useRef } from 'react';
import { FaArrowLeft, FaCheck, FaCheckDouble, FaTimes } from 'react-icons/fa';
import { ASK } from '../components/ask';
import { D10Icon } from '../components/D10Icon';
import { Markdown } from '../components/RichText';
import { ShareButton } from '../components/ShareButton';
import { StarButton } from '../components/StarButton';
import { resultOf } from '../engine/action';
import type { Stat } from '../engine/action';
import { nameOf } from '../engine/text';
import type { GameMode } from '../engine/types';
import { useI18n } from '../i18n/context';
import { hrefFor } from '../state/useRoute';
import { CategoryIcon } from './CategoryIcon';
import { OUTCOMES, linked, moveOf, movesOf } from './content';
import type { Category, Move, Outcome } from './content';
import type { Roller } from './roller';
import { splitRollOption } from './rollOption';
import { blockFor, rowOf, setupOf, tableRolls } from './rolls';
import { tint } from '../components/tint';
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

/** Põe o bloco logo abaixo do cabeçalho preso. No desktop só o painel rola; no resto, a página. */
function jump(id: string) {
  const block = document.getElementById(id);
  const panel = block?.closest<HTMLElement>('.move');
  const head = panel?.querySelector<HTMLElement>('.move-top');
  if (!block || !panel || !head) return;
  const inPanel = getComputedStyle(panel).overflowY === 'auto';
  const { position, top } = getComputedStyle(head);
  const covered = position === 'sticky' ? parseFloat(top) + head.offsetHeight : 0;
  const start = inPanel ? panel.getBoundingClientRect().top : 0;
  (inPanel ? panel : window).scrollBy({
    top: block.getBoundingClientRect().top - start - covered - 14,
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
  });
}

/** O movimento: página inteira no celular, painel ao lado da lista no desktop. */
export function MovePanel({ move, game, category, back, favorites, roller, onAsk }: { roller: Roller; onAsk: (stat?: Stat) => void; favorites: MoveFavorites; move: Move; game: GameMode; category: Category; back: string }) {
  const { lang, t } = useI18n();
  const english = moveOf(game, move.id, 'en')!.title;
  const first = movesOf(game, lang).find((m) => m.categoryId === move.categoryId)?.id === move.id;
  const outcomes = OUTCOMES.filter((k) => move.outcomes[k]);

  const setup = setupOf(game, move.id);
  const tables = tableRolls(game, move.id);
  const { latest } = roller;
  // Onde o resultado à mostra caiu: um bloco deste movimento ou uma linha da tabela dele.
  const landed = latest && 'roll' in latest && latest.roll.move?.id === move.id ? blockFor(resultOf(latest.roll), move.outcomes) : undefined;
  const drawn = latest && 'root' in latest ? latest.root : undefined;
  const table = tables.find((x) => x.oracle === drawn?.id);
  const hitRow = table && drawn?.roll !== undefined ? rowOf(move.tables![0].rows, table.column, drawn.roll) : -1;
  const target = landed ? `move-${landed}` : hitRow >= 0 ? `move-row-${hitRow}` : '';

  // Leva a tela até lá quando sai um resultado, não ao reabrir o movimento.
  const mark = target && JSON.stringify(latest);
  const seen = useRef(mark);
  useEffect(() => {
    if (mark && seen.current !== mark) jump(target);
    seen.current = mark;
  }, [mark, target]);

  const stat = (s: Stat) => (
    <button key={s} type="button" className="chip roll-chip" onClick={() => onAsk(s)}><D10Icon /> {t('roll.with', { stat: t(`stat.${s}`) })}</button>
  );
  // Movimento que só tem tabela rola direto; o que pede sucesso ou falha passa pela janela.
  const quick = setup ? () => onAsk() : tables.length > 0 ? () => roller.onOracle(tables[0].oracle) : undefined;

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
        {(outcomes.length > 0 || quick) && (
          <div className="move-jump" role="group" aria-label={t('moves.jump')}>
            {outcomes.length > 0 && (['trigger', ...outcomes] as const).map((k) => <button key={k} type="button" onClick={() => jump(`move-${k}`)}>{t(`moves.jump.${k}`)}</button>)}
            {quick && <button type="button" className="move-roll" onClick={quick}><D10Icon /> {t('roll.roll')}</button>}
          </div>
        )}
      </div>

      <div className="move-body">
        <div className="prose" id="move-trigger">
          <Rich text={move.trigger} game={game} />
        </div>
        {move.rollOptions && (
          <ul className="roll-options">
            {move.rollOptions.map((o, i) => {
              const { approach, stat: label } = splitRollOption(o);
              const stats = setup?.kind === 'action' ? setup.options[i] : [];
              return label && stats.length === 1
                ? <li key={o}><button type="button" onClick={() => onAsk(stats[0])}><span><Rich text={approach} game={game} /></span><strong className="stat"><D10Icon /> {label}</strong></button></li>
                : <li key={o} className="roll-option-many"><div><Rich text={approach} game={game} /></div><div className="chips">{stats.map(stat)}</div></li>;
            })}
          </ul>
        )}
        {setup?.kind === 'progress' && <button type="button" className="secondary roll-main" onClick={() => onAsk()}><D10Icon /> {t('roll.rollProgress')}</button>}
        {setup?.kind === 'action' && !move.rollOptions && <div className="chips">{setup.stats.map(stat)}</div>}
        {move.bullets && <div className="prose"><Rich text={move.bullets.map((b) => `- ${b}`).join('\n')} game={game} /></div>}
        {outcomes.map((k) => (
          <section key={k} id={`move-${k}`} className={`outcome outcome-${k}${landed === k ? ' landed' : ''}`}>
            <h2>{GLYPH[k]} {t(`moves.${k}`)}</h2>
            <div className="prose"><Rich text={move.outcomes[k]!} game={game} /></div>
          </section>
        ))}
        {move.id === 'ask-the-oracle' && (
          <div className="chips">
            {ASK[game].map(({ id }) => <button key={id} type="button" className="chip roll-chip" onClick={() => roller.onOracle(id)}><D10Icon /> {nameOf(id, lang)}</button>)}
          </div>
        )}
        {tables.length > 0 && (
          <div className="chips">
            {tables.map(({ oracle, label }) => (
              <button key={oracle} type="button" className="chip roll-chip" onClick={() => roller.onOracle(oracle)}>
                <D10Icon /> {label === 'standard' || label === 'alternate' ? t(`roll.table.${label}`) : label ? `${t('roll.table')}: ${t(`stat.${label}`)}` : t('roll.table')}
              </button>
            ))}
          </div>
        )}
        {move.tables?.map((table, i) => (
          <div key={i} className="move-table">
            <table>
              <thead><tr>{table.headers.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
              <tbody>
                {table.rows.map((row, r) => (
                  <tr key={r} id={i === 0 ? `move-row-${r}` : undefined} className={i === 0 && r === hitRow ? 'landed' : undefined}>{row.map((cell, c) => <td key={c} className={/^[\d–\-—+\s]+$/.test(cell) ? 'num' : undefined}><Rich text={cell} game={game} /></td>)}</tr>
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
