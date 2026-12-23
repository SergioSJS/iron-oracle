import { bookNumbering } from '../i18n/oracleTranslations/numbering';
import type { Language, OracleRow, TableNode } from './types';

export interface NumberedRow {
  min: number;
  max: number;
  row: OracleRow & { min: number };
}

const cache = new Map<string, NumberedRow[]>();

/**
 * Linhas roláveis na ordem e com as faixas do livro daquele idioma. O número é
 * o do livro; `row` é sempre a linha original, dona dos links e das regras.
 */
export function numbered(table: TableNode, lang: Language = 'en'): NumberedRow[] {
  const key = `${lang}:${table.id}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const rows = table.rows.filter((r): r is OracleRow & { min: number } => r.min != null);
  const book = lang === 'pt' ? bookNumbering[table.id] : undefined;
  const byMin = new Map(rows.map((r) => [r.min, r]));
  const list = book
    ? book.map(([min, id], i) => ({ min, max: (book[i + 1]?.[0] ?? 101) - 1, row: byMin.get(id)! }))
    : rows.map((row) => ({ min: row.min, max: row.max ?? row.min, row }));
  cache.set(key, list);
  return list;
}

/** Faixa que contém a jogada. Resultado antigo ou rolado no outro idioma usa a numeração em que saiu. */
export function rangeOf(table: TableNode, roll: number, row: number | undefined, lang: Language): NumberedRow | undefined {
  const find = (l: Language) => numbered(table, l).find((n) => n.row.min === row && roll >= n.min && roll <= n.max);
  return find(lang) ?? find(lang === 'pt' ? 'en' : 'pt');
}
