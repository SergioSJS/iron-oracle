import { nodes } from '../engine/data';
import { isValidSite } from '../engine/delve';
import type { DelveEntry, Site } from '../engine/delve';
import { recipes } from '../engine/recipes';
import { rowFor } from '../engine/roll';
import type { LogEntry, RollNode } from '../engine/types';

const known = (id: string) => nodes.has(id) || recipes.some((r) => `recipe:${r.id}` === id);

function isRollNode(v: unknown): v is RollNode {
  const n = v as RollNode | null;
  if (!n || typeof n.id !== 'string' || !known(n.id)) return false;
  const node = nodes.get(n.id);
  // Uma atualização dos dados pode tirar a linha de um resultado antigo.
  if (node?.kind === 'table' && !rowFor(node, n.row)) return false;
  return Array.isArray(n.children) && n.children.every(isRollNode);
}

const text = (v: unknown) => (typeof v === 'string' && v ? v : undefined);
const list = (v: unknown) => (Array.isArray(v) ? v : []);

export const parseIds = (v: unknown): string[] => list(v).filter((id): id is string => typeof id === 'string' && known(id));

export const parseLog = (v: unknown): LogEntry[] => list(v)
  .filter((e: LogEntry | null) => !!e?.key && isRollNode(e.root))
  .map((e: LogEntry) => ({ ...e, question: text(e.question), note: text(e.note) }));

export const parseDelveLog = (v: unknown): DelveEntry[] =>
  list(v).filter((e: DelveEntry | null) => !!e?.key && Array.isArray(e.results) && e.results.every(isRollNode));

/** Aceita também o formato da versão 2 (`themeId`, `domainId`, `siteRank`). */
export function parseSite(v: unknown): Site | null {
  const raw = v as (Site & { themeId?: string; domainId?: string; siteRank?: Site['rank']; isActive?: boolean }) | null;
  if (!raw || raw.isActive === false) return null;
  const site = {
    theme: raw.theme ?? raw.themeId ?? '',
    domain: raw.domain ?? raw.domainId ?? '',
    rank: raw.rank ?? raw.siteRank ?? 'dangerous',
    progress: Math.min(40, Math.max(0, Number(raw.progress) || 0)),
  };
  return isValidSite(site) ? site : null;
}
