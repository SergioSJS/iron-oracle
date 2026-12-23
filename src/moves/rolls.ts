import { ALL_STATS } from '../engine/action';
import type { ActionOutcome, Stat } from '../engine/action';
import type { GameMode } from '../engine/types';
import { moveOf } from './content';
import type { Move, Outcome } from './content';

// O que cada movimento manda rolar, lido do texto em inglês: os ids são os mesmos nas duas línguas.

/** Atributos citados como "+iron", na ordem do texto. */
export function statsIn(text: string): Stat[] {
  const words = ALL_STATS.map((s) => (s === 'companion' ? "your companion's health" : s)).join('|');
  return [...new Set([...text.matchAll(new RegExp(`\\+(${words})\\b`, 'gi'))].map((m) => (/companion/i.test(m[1]) ? 'companion' : (m[1].toLowerCase() as Stat))))];
}

export type Setup =
  | { kind: 'progress' }
  | { kind: 'action'; stats: Stat[]; /** Atributos de cada linha de `rollOptions`. */ options: Stat[][]; /** "o que for maior" */ highest: boolean };

/** Que rolagem o movimento pede, ou null se ele não pede sucesso ou falha. */
export function setupOf(game: GameMode, id: string): Setup | null {
  const move = moveOf(game, id, 'en');
  if (!move || !Object.keys(move.outcomes).length) return null;
  if (/progress/i.test(move.tag ?? '')) return { kind: 'progress' };
  const options = (move.rollOptions ?? []).map(statsIn);
  return { kind: 'action', stats: [...new Set([...statsIn(move.trigger), ...options.flat()])], options, highest: /whichever is higher/i.test(move.trigger) };
}

/** O bloco do movimento em que o resultado cai: Reparar só tem um "sucesso". */
export function blockFor(outcome: ActionOutcome, outcomes: Move['outcomes']): Outcome | undefined {
  const key = ({ strong_hit: 'strongHit', weak_hit: 'weakHit', miss: 'miss' } as const)[outcome];
  if (outcomes[key]) return key;
  return key !== 'miss' && outcomes.hit ? 'hit' : undefined;
}

export interface TableRoll {
  /** Tabela de oráculo com as mesmas linhas. */
  oracle: string;
  /** Coluna das faixas na tabela impressa no movimento. */
  column: number;
  label?: 'standard' | 'alternate' | Stat;
}

const DELVE = 'delve/oracles/moves';
const SPECIAL: Record<string, TableRoll[]> = {
  'reveal-a-danger': [{ oracle: `${DELVE}/reveal_a_danger`, column: 0, label: 'standard' }, { oracle: `${DELVE}/reveal_a_danger_alt`, column: 1, label: 'alternate' }],
  'delve-the-depths': (['edge', 'shadow', 'wits'] as const).map((s, column) => ({ oracle: `${DELVE}/delve_the_depths/${s}`, column, label: s })),
  'find-an-opportunity': [{ oracle: `${DELVE}/find_an_opportunity`, column: 0 }],
  'advance-a-threat': [{ oracle: `${DELVE}/advance_a_threat`, column: 0 }],
};
const PLAIN: Record<GameMode, { ruleset: string; ids: string[] }> = {
  ironsworn: { ruleset: 'classic', ids: ['pay-the-price', 'endure-harm', 'endure-stress'] },
  starforged: { ruleset: 'starforged', ids: ['begin-a-session', 'make-a-discovery', 'confront-chaos', 'take-decisive-action', 'endure-harm', 'endure-stress', 'withstand-damage', 'pay-the-price'] },
};

/** Tabelas d100 do movimento. São oráculos: rolam e entram no diário como qualquer outro. */
export function tableRolls(game: GameMode, id: string): TableRoll[] {
  if (game === 'ironsworn' && SPECIAL[id]) return SPECIAL[id];
  const { ruleset, ids } = PLAIN[game];
  return ids.includes(id) ? [{ oracle: `${ruleset}/oracles/moves/${id.replaceAll('-', '_')}`, column: 0 }] : [];
}

/** Linha da tabela impressa em que o d100 caiu, ou -1. */
export const rowOf = (rows: string[][], column: number, roll: number) =>
  rows.findIndex((row) => {
    const m = /^\s*(\d+)(?:\s*[–-]\s*(\d+))?\s*$/.exec(row[column] ?? '');
    return !!m && roll >= Number(m[1]) && roll <= Number(m[2] ?? m[1]);
  });
