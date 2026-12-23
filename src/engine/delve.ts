import { SCORE_MAX, outcomeOf } from './action';
import type { ActionOutcome } from './action';
import { getTable, siteDomains, siteThemes } from './data';
import { rollTable, rowFor } from './roll';
import type { RollContext, RollNode } from './types';

export type SiteRank = 'troublesome' | 'dangerous' | 'formidable' | 'extreme' | 'epic';
export type DelveStat = 'edge' | 'shadow' | 'wits';

export const RANKS: SiteRank[] = ['troublesome', 'dangerous', 'formidable', 'extreme', 'epic'];
export const STATS: DelveStat[] = ['edge', 'shadow', 'wits'];
export const MAX_TICKS = 40;
export const TICKS: Record<SiteRank, number> = { troublesome: 12, dangerous: 8, formidable: 4, extreme: 2, epic: 1 };

export interface Site {
  theme: string;
  domain: string;
  rank: SiteRank;
  /** 0 a 40 riscos; quatro por caixa. */
  progress: number;
  name?: string;
}

export interface DelveEntry {
  key: string;
  at: number;
  kind: 'delve' | 'feature' | 'danger' | 'opportunity' | 'objective' | 'oracle';
  stat?: DelveStat;
  bonus?: number;
  action?: number;
  challenge?: [number, number];
  /** Dado de ação mais atributo, ou caixas cheias no objetivo. No máximo 10. */
  score?: number;
  outcome?: ActionOutcome;
  /** Riscos somados à trilha por esta jogada. */
  ticks: number;
  /** Falta escolher entre progresso e oportunidade. */
  choice?: boolean;
  results: RollNode[];
}

const die = (sides: number, ctx: RollContext) => ctx.die?.(sides) ?? 1 + Math.floor((ctx.random ?? Math.random)() * sides);

/** 1–20 na carta de tema, 21–100 na de domínio. */
export function rollFeature(site: Site, ctx: RollContext): RollNode[] {
  const kind = die(100, ctx) <= 20 ? 'site_themes' : 'site_domains';
  const key = kind === 'site_themes' ? site.theme : site.domain;
  return [rollTable(`delve/${kind}/${key}/features`, ctx)];
}

/** Rola Revelar um Perigo; 1–30 e 31–45 mandam para as cartas do sítio. */
export function rollDanger(site: Site, ctx: RollContext): RollNode[] {
  const table = 'delve/oracles/moves/reveal_a_danger';
  const attach = (node: RollNode): RollNode => {
    if (node.id !== table) return node;
    const at = getTable(table).rows.indexOf(rowFor(getTable(table), node.row)!);
    // A carta usa o mesmo dado que já saiu.
    const card = at === 0 ? `delve/site_themes/${site.theme}/dangers` : at === 1 ? `delve/site_domains/${site.domain}/dangers` : null;
    if (!card) return { ...node, children: node.children.map(attach) };
    const row = getTable(card).rows.find((r) => node.roll! >= r.min! && node.roll! <= (r.max ?? r.min!));
    return row ? { id: card, roll: node.roll, row: row.min!, children: [] } : { ...node, children: [rollTable(card, ctx)] };
  };
  return [attach(rollTable(table, ctx))];
}

export const rollOpportunity = (ctx: RollContext): RollNode[] => [rollTable('delve/oracles/moves/find_an_opportunity', ctx)];

type Draft = Omit<DelveEntry, 'key' | 'at'>;

/** Explorar as Profundezas, com o que cada resultado manda fazer. */
export function delveTheDepths(site: Site, stat: DelveStat, bonus: number, ctx: RollContext): Draft {
  const action = die(6, ctx);
  const challenge: [number, number] = [die(10, ctx), die(10, ctx)];
  const score = Math.min(SCORE_MAX, action + bonus);
  const outcome = outcomeOf(score, challenge);
  const base = { kind: 'delve' as const, stat, bonus, action, score, challenge, outcome };
  const step = TICKS[site.rank];

  if (outcome === 'miss') return { ...base, ticks: 0, results: rollDanger(site, ctx) };
  if (outcome === 'strong_hit') return { ...base, ticks: step, results: [...rollFeature(site, ctx), ...rollOpportunity(ctx)] };

  const table = getTable(`delve/oracles/moves/delve_the_depths/${stat}`);
  const node = rollTable(table.id, ctx);
  const at = table.rows.indexOf(rowFor(table, node.row)!);
  // Ordem fixa nas três tabelas: perigo, progresso, escolha, ambos, dobro + perigo.
  if (at === 2) return { ...base, ticks: 0, choice: true, results: [node] };
  const danger = at === 0 || at === 4 ? rollDanger(site, ctx) : [];
  const opportunity = at === 3 ? rollOpportunity(ctx) : [];
  return { ...base, ticks: at === 4 ? step * 2 : step, results: [node, ...rollFeature(site, ctx), ...opportunity, ...danger] };
}

/** Localizar seu Objetivo: caixas cheias contra os dados de desafio. */
export function locateObjective(site: Site, ctx: RollContext): Draft {
  const challenge: [number, number] = [die(10, ctx), die(10, ctx)];
  const score = Math.floor(site.progress / 4);
  return { kind: 'objective', score, challenge, outcome: outcomeOf(score, challenge), ticks: 0, results: [] };
}

export const isValidSite = (s: Site | null): s is Site => !!s && siteThemes.has(s.theme) && siteDomains.has(s.domain) && s.rank in TICKS;
