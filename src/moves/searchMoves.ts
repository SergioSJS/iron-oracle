import { normalize } from '../engine/search';
import type { GameMode, Language } from '../engine/types';
import { categoriesOf, moveOf, movesOf, plainText } from './content';
import type { Move } from './content';

/** Título (nos dois idiomas) primeiro, depois o gatilho, depois o resto do texto. */
export function searchMoves(query: string, game: GameMode, delve: boolean, lang: Language): Move[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const has = (text: string) => { const n = normalize(text); return words.every((w) => n.includes(w)); };
  const shown = new Set(categoriesOf(game, delve, lang).map((c) => c.id));
  const rank = (m: Move): number => {
    const other = moveOf(game, m.id, lang === 'pt' ? 'en' : 'pt')?.title ?? '';
    if (has(m.title)) return normalize(m.title).startsWith(words[0]) ? 0 : 1;
    if (has(other)) return 2;
    const text = (parts: Array<string | undefined>) => plainText(parts.filter(Boolean).join(' '), game, lang);
    if (has(text([m.trigger, ...(m.rollOptions ?? [])]))) return 3;
    const rest = [...(m.bullets ?? []), ...Object.values(m.outcomes), ...(m.tables ?? []).flatMap((t) => t.rows.flat())];
    return words.join('').length > 2 && has(text(rest)) ? 4 : -1;
  };
  return movesOf(game, lang)
    .filter((m) => shown.has(m.categoryId))
    .map((move, order) => ({ move, order, score: rank(move) }))
    .filter((x) => x.score >= 0)
    .sort((a, b) => a.score - b.score || a.order - b.order)
    .map((x) => x.move);
}
