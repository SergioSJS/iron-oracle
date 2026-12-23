import { nodes } from './data';
import { recipes } from './recipes';
import { fullNameOf, nameOf, plain, rowText } from './text';
import type { GameMode, Language } from './types';

export const normalize = (s: string) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

export interface SearchHit {
  id: string;
  title: string;
  /** Linha que casou, quando o nome da tabela não casou. */
  row?: string;
}

interface Indexed {
  id: string;
  title: string;
  names: string;
  rows: Array<{ text: string; key: string }>;
}

const cache = new Map<string, Indexed[]>();

function indexFor(game: GameMode, delve: boolean, lang: Language): Indexed[] {
  const key = `${game}/${delve}/${lang}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const both = (fn: (l: Language) => string) => normalize(`${fn('pt')} ${fn('en')}`);
  const list: Indexed[] = recipes
    .filter((r) => r.game === game && (delve || !r.delve))
    .map((r) => ({ id: `recipe:${r.id}`, title: nameOf(`recipe:${r.id}`, lang), names: both((l) => nameOf(`recipe:${r.id}`, l)), rows: [] }));
  for (const node of nodes.values()) {
    if (node.game !== game || (node.delve && !delve) || node.kind !== 'table') continue;
    list.push({
      id: node.id,
      title: fullNameOf(node.id, lang),
      names: both((l) => fullNameOf(node.id, l)),
      rows: node.rows
        .filter((r) => r.min != null)
        .map((r) => ({ text: plain(rowText(node.id, r, lang)), key: normalize(plain(`${rowText(node.id, r, 'pt')} ${rowText(node.id, r, 'en')}`)) })),
    });
  }
  cache.set(key, list);
  return list;
}

/** Busca por nome (primeiro) e por linha, em português ou inglês, sem ligar para acento. */
export function search(query: string, game: GameMode, delve: boolean, lang: Language, limit = 30): SearchHit[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const matches = (text: string) => words.every((w) => text.includes(w));
  const list = indexFor(game, delve, lang);
  const byName = list
    .filter((i) => matches(i.names))
    .sort((a, b) => Number(!normalize(a.title).startsWith(words[0])) - Number(!normalize(b.title).startsWith(words[0])) || a.title.length - b.title.length)
    .map(({ id, title }) => ({ id, title }));
  if (byName.length >= limit) return byName.slice(0, limit);
  const named = new Set(byName.map((h) => h.id));
  const byRow = words.join('').length < 3 ? [] : list.flatMap((i) => {
    if (named.has(i.id)) return [];
    const row = i.rows.find((r) => matches(r.key));
    return row ? [{ id: i.id, title: i.title, row: row.text }] : [];
  });
  return [...byName, ...byRow].slice(0, limit);
}
