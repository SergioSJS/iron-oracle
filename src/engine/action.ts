import type { Die, Language } from './types';

// Rolagem de movimento: d6 + atributo + adicionais contra 2d10, ou o progresso contra 2d10.

export type ActionOutcome = 'strong_hit' | 'weak_hit' | 'miss';

export const CORE_STATS = ['edge', 'heart', 'iron', 'shadow', 'wits'] as const;
const METERS = ['health', 'spirit', 'supply', 'integrity', 'companion'] as const;
export const ALL_STATS = [...CORE_STATS, ...METERS] as const;
export type Stat = (typeof ALL_STATS)[number];

/** Nos dois livros, a pontuação de ação e a de progresso vão até 10. */
export const SCORE_MAX = 10;
export const MOMENTUM = { min: -6, max: 10, reset: 2 };

/** O que se pede para rolar. Título nas duas línguas: o diário não carrega o texto dos movimentos. */
export interface ActionRequest {
  move?: { id: string; title: Record<Language, string> };
  kind: 'action' | 'progress';
  stat?: Stat;
  /** Valor do atributo, ou a pontuação de progresso. */
  value: number;
  adds: number;
  /** Ímpeto na hora da rolagem: negativo e igual ao d6, anula o dado. */
  momentum: number;
}

export interface ActionRoll extends ActionRequest {
  /** Ausente na rolagem de progresso. */
  action?: number;
  challenge: [number, number];
  /** Ímpeto queimado, que tomou o lugar da pontuação. */
  burned?: number;
}

export function outcomeOf(score: number, challenge: [number, number]): ActionOutcome {
  const beaten = challenge.filter((c) => score > c).length;
  return beaten === 2 ? 'strong_hit' : beaten === 1 ? 'weak_hit' : 'miss';
}

export const isCancelled = (r: ActionRoll) => r.action !== undefined && r.momentum < 0 && r.action === -r.momentum;

/** Pontuação dos dados, antes de queimar ímpeto. */
export const rolledScore = (r: ActionRoll) =>
  Math.min(SCORE_MAX, r.kind === 'progress' ? r.value : (isCancelled(r) ? 0 : r.action!) + r.value + r.adds);

export const scoreOf = (r: ActionRoll) => r.burned ?? rolledScore(r);
export const resultOf = (r: ActionRoll) => outcomeOf(scoreOf(r), r.challenge);

const RANK: Record<ActionOutcome, number> = { miss: 0, weak_hit: 1, strong_hit: 2 };

/** Resultado que queimar o ímpeto daria, ou null se não melhora nada. */
export function burnOutcome(r: ActionRoll, momentum: number): ActionOutcome | null {
  if (r.kind !== 'action' || r.burned !== undefined || momentum <= 0) return null;
  const next = outcomeOf(momentum, r.challenge);
  return RANK[next] > RANK[resultOf(r)] ? next : null;
}

export function rollAction(request: ActionRequest, die?: Die, random: () => number = Math.random): ActionRoll {
  const cast = (sides: number) => die?.(sides) ?? 1 + Math.floor(random() * sides);
  const { move, kind, stat, value, adds, momentum } = request;
  const action = kind === 'action' ? cast(6) : undefined;
  return { move, kind, stat, value, adds, momentum, action, challenge: [cast(10), cast(10)] };
}
