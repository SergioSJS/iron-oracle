import { forRegion, getTable, nodes, resolveId } from './data';
import { numbered } from './numbering';
import { recipeForCollection, runRecipe } from './recipes';
import type { Die, OracleRow, RollContext, RollNode, TableNode } from './types';

const LINK = /\[([^\]]+)\]\(id:([^)]+)\)/g;
const MAX_DEPTH = 5;

export interface RowLink {
  label: string;
  target: string;
}

export function linksIn(text: string): RowLink[] {
  return [...text.matchAll(LINK)].map((m) => ({ label: m[1], target: m[2] }));
}

const isSelfRoll = (r: OracleRow) =>
  /^roll again/i.test(r.text) || !!r.oracle_rolls?.some((o) => o.oracle === null && (o.number_of_rolls ?? 1) > 0);

/** Só links e conectivos ("[Ação] + [Tema]"), sem outra frase em volta. */
const isPureLink = (text: string) => /^[\s+]*(of|of the)?[\s+]*$/i.test(text.replace(LINK, ' ').replace(/\*[^*]*\*/g, '').trim());

export function rowFor(table: TableNode, min: number | undefined): OracleRow | undefined {
  return table.rows.find((r) => r.min === min);
}

function draw(table: TableNode, ctx: RollContext, skip: (r: OracleRow) => boolean): RollNode {
  const rows = numbered(table, ctx.lang);
  const low = Math.min(...rows.map((r) => r.min));
  const high = Math.max(...rows.map((r) => r.max));
  const random = ctx.random ?? Math.random;
  let last: RollNode | null = null;
  for (let tries = 0; tries < 200; tries++) {
    // Só a primeira tentativa usa o dado da mesa: repetir linha proibida é com o app.
    const thrown = tries === 0 && low === 1 && high === 100 ? ctx.die?.(100) : undefined;
    const roll = thrown ?? low + Math.floor(random() * (high - low + 1));
    const row = rows.find((r) => roll >= r.min && roll <= r.max)?.row;
    if (!row) continue;
    last = { id: table.id, roll, row: row.min, children: [] };
    if (!skip(row)) return last;
  }
  if (!last) throw new Error(`No row matched in ${table.id}`);
  return last;
}

/** Rola uma tabela e tudo o que a linha sorteada manda rolar junto. */
export function rollTable(id: string, ctx: RollContext, depth = 0, skip: (r: OracleRow) => boolean = () => false): RollNode {
  const table = getTable(id);
  const node = draw(table, ctx, skip);
  const row = rowFor(table, node.row);
  if (!row || depth >= MAX_DEPTH) return node;

  // "Role duas vezes": repete nesta mesma tabela, sem cair de novo na mesma linha.
  if (isSelfRoll(row)) {
    const rule = row.oracle_rolls?.find((o) => o.oracle === null);
    const seen = new Set<number | undefined>();
    for (let i = 0; i < (rule?.number_of_rolls ?? 1); i++) {
      const child = rollTable(id, ctx, depth + 1, (r) => isSelfRoll(r) || (rule?.duplicates === 'reroll' && seen.has(r.min!)));
      seen.add(child.row);
      node.children.push(child);
    }
    return node;
  }

  const queued: string[] = [];
  const enqueue = (raw: string, times = 1) => {
    const resolved = resolveId(raw, id);
    const target = resolved && forRegion(resolved, ctx.region);
    if (!target || target === id || queued.includes(target) || nodes.get(target)?.kind !== 'table') return;
    for (let i = 0; i < times; i++) queued.push(target);
  };
  if (row.embed_table) enqueue(row.embed_table);
  for (const o of row.oracle_rolls ?? []) {
    const times = o.number_of_rolls ?? 1;
    if (o.oracle && (o.auto || times > 1)) enqueue(o.oracle, times);
  }
  if (!row.embed_table && isPureLink(row.text)) linksIn(row.text).forEach((l) => enqueue(l.target));

  const seen = new Map<string, Set<number | undefined>>();
  for (const target of queued) {
    const used = seen.get(target) ?? new Set();
    const child = rollTable(target, ctx, depth + 1, (r) => used.has(r.min!));
    seen.set(target, used.add(child.row));
    node.children.push(child);
  }
  return node;
}

/** Rola qualquer id: tabela, coleção (com sua receita, se houver) ou link. */
export function rollAny(rawId: string, ctx: RollContext, from?: string): RollNode | null {
  if (rawId.startsWith('recipe:')) return runRecipe(rawId.slice(7), ctx);
  const resolved = resolveId(rawId, from);
  if (!resolved) return null;
  const id = forRegion(resolved, ctx.region);
  const node = nodes.get(id);
  if (!node) return null;
  if (node.kind === 'table') return rollTable(id, ctx);
  const recipe = recipeForCollection(id);
  if (recipe) return { id, children: recipe(ctx) };
  return {
    id,
    children: node.children
      .map((c) => forRegion(c, ctx.region))
      .filter((c) => nodes.get(c)?.kind === 'table')
      .map((c) => rollTable(c, ctx)),
  };
}

/** Várias tabelas em um toque: um conjunto pronto, ou o "Rolar tudo" de um grupo. */
export function isSet(rawId: string, from?: string) {
  if (rawId.startsWith('recipe:')) return true;
  const id = resolveId(rawId, from);
  return !!id && nodes.get(id)?.kind === 'collection';
}

export type Path = number[];

/** Copia a árvore trocando só o nó no caminho indicado. */
export function updateAt(root: RollNode, path: Path, fn: (n: RollNode) => RollNode | null): RollNode | null {
  if (path.length === 0) return fn(root);
  const [head, ...rest] = path;
  const children = root.children.flatMap((c, i) => {
    if (i !== head) return [c];
    const next = updateAt(c, rest, fn);
    return next ? [next] : [];
  });
  return { ...root, children };
}

export const appendAt = (root: RollNode, path: Path, child: RollNode) =>
  updateAt(root, path, (n) => ({ ...n, children: [...n.children, child] })) ?? root;

export const nodeAt = (root: RollNode, path: Path): RollNode | undefined => path.reduce<RollNode | undefined>((n, i) => n?.children[i], root);

const MAX_THROWN = 6;

/**
 * Quantos dados jogar na mesa: o mínimo que a rolagem sempre usa. O que
 * depender do resultado (um "role duas vezes") sai do gerador comum.
 */
export function diceNeeded(run: (die: Die) => unknown): Map<number, number> {
  const runs = Array.from({ length: 16 }, () => {
    const used = new Map<number, number>();
    run((sides) => void used.set(sides, (used.get(sides) ?? 0) + 1));
    return used;
  });
  const least = [...runs[0].keys()].map((sides): [number, number] => [sides, Math.min(MAX_THROWN, ...runs.map((r) => r.get(sides) ?? 0))]);
  return new Map(least.filter(([, n]) => n > 0));
}

/**
 * Entrega os valores lidos dos dados 3D. No par percentual, "00" e "0" somam 0, que é 100. Em outro dado,
 * 0 é leitura falha: melhor sortear tudo do que inventar um número. O que não veio sai do gerador comum.
 */
export function readDice(dice: { sides: string | number; value: number }[]): Die {
  const pool = new Map<number, number[]>();
  for (const { sides: raw, value: read } of dice) {
    const sides = Number(String(raw).replace(/^d/i, ''));
    const value = sides === 100 && read === 0 ? 100 : read;
    if (value === 0) throw new Error('unread die');
    if (value >= 1 && value <= sides) pool.set(sides, [...(pool.get(sides) ?? []), value]);
  }
  return (sides) => pool.get(sides)?.shift();
}
