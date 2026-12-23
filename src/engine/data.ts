import classic from '@datasworn/ironsworn-classic/json/classic.json';
import delve from '@datasworn/ironsworn-classic-delve/json/delve.json';
import starforged from '@datasworn/starforged/json/starforged.json';
import type { GameMode, OracleNode, OracleRow, Reference, Region, TableNode } from './types';

type Raw = Record<string, unknown> & {
  _id: string;
  name: string;
  rows?: OracleRow[];
  oracle_type?: string;
  contents?: Record<string, Raw>;
  collections?: Record<string, Raw>;
  recommended_rolls?: { min: number; max: number };
};

export interface SiteCard {
  id: string;
  name: string;
  name_pt?: string;
  text: string;
  text_pt?: string;
  features: OracleRow[];
  dangers: OracleRow[];
  custom: boolean;
}

export const REGIONS: Region[] = ['terminus', 'outlands', 'expanse'];

export const nodes = new Map<string, OracleNode>();
export const references = new Map<string, Reference>();
export const siteThemes = new Map<string, SiteCard>();
export const siteDomains = new Map<string, SiteCard>();
/** Coleções de primeiro nível, na ordem do livro. */
export const roots: Record<GameMode, string[]> = { ironsworn: [], starforged: [] };

function addNode(raw: Raw, game: GameMode, isDelve: boolean, parent: string | null) {
  const base = { id: raw._id, name: raw.name, game, delve: isDelve, parent };
  if (raw.rows) {
    nodes.set(raw._id, { ...base, kind: 'table', rows: raw.rows, recommended: raw.recommended_rolls });
    return;
  }
  const kids = [...Object.values(raw.contents ?? {}), ...Object.values(raw.collections ?? {})];
  const children = kids.map((k) => k._id);
  nodes.set(raw._id, {
    ...base,
    kind: 'collection',
    children,
    variants: raw.oracle_type === 'table_shared_text',
    byRegion: children.length === 3 && REGIONS.every((r) => children.some((c) => c.endsWith(`/${r}`))),
  });
  kids.forEach((k) => addNode(k, game, isDelve, raw._id));
}

function addReferences(value: unknown) {
  if (!value || typeof value !== 'object') return;
  const raw = value as Raw & { type?: string; text?: string; summary?: string; description?: string; quest_starter?: string };
  if (raw.type === 'move' && raw.text) {
    references.set(raw._id, { id: raw._id, name: raw.name, text: raw.text });
    return;
  }
  if (raw.type === 'atlas_entry') {
    const text = [raw.summary, raw.description, raw.quest_starter && `__Quest starter:__ ${raw.quest_starter}`];
    references.set(raw._id, { id: raw._id, name: raw.name, text: text.filter(Boolean).join('\n\n') });
    return;
  }
  Object.values(raw).forEach(addReferences);
}

type RawCard = { name: string; name_pt?: string; summary?: string; text?: string; text_pt?: string; features: OracleRow[]; dangers: OracleRow[] };

function addSiteCard(kind: 'site_themes' | 'site_domains', key: string, raw: RawCard, custom: boolean) {
  const id = `delve/${kind}/${key}`;
  (kind === 'site_themes' ? siteThemes : siteDomains).set(key, {
    id,
    name: raw.name,
    name_pt: raw.name_pt,
    text: raw.summary ?? raw.text ?? '',
    text_pt: raw.text_pt,
    features: raw.features,
    dangers: raw.dangers,
    custom,
  });
  const base = { game: 'ironsworn' as const, delve: true };
  const children = [`${id}/features`, `${id}/dangers`];
  nodes.set(id, { ...base, id, name: raw.name, parent: null, kind: 'collection', children, byRegion: false, variants: false });
  nodes.set(children[0], { ...base, id: children[0], name: 'Feature', parent: id, kind: 'table', rows: raw.features });
  nodes.set(children[1], { ...base, id: children[1], name: 'Danger', parent: id, kind: 'table', rows: raw.dangers });
}

for (const [ruleset, game, isDelve] of [
  [classic, 'ironsworn', false],
  [delve, 'ironsworn', true],
  [starforged, 'starforged', false],
] as const) {
  const data = ruleset as unknown as { oracles: Record<string, Raw>; moves: unknown; atlas?: unknown };
  for (const raw of Object.values(data.oracles)) {
    addNode(raw, game, isDelve, null);
    roots[game].push(raw._id);
  }
  addReferences(data.moves);
  addReferences(data.atlas);
}

for (const kind of ['site_themes', 'site_domains'] as const) {
  const cards = (delve as unknown as Record<string, Record<string, RawCard>>)[kind];
  for (const [key, raw] of Object.entries(cards)) addSiteCard(kind, key, raw, false);
}

// Cartas extras: basta soltar um JSON em src/data/customThemes ou customDomains.
type CustomCard = RawCard & { id: string };
function addCustom(kind: 'site_themes' | 'site_domains', modules: Record<string, { default: CustomCard | CustomCard[] }>) {
  for (const { default: data } of Object.values(modules)) {
    for (const card of Array.isArray(data) ? data : [data]) if (card?.id) addSiteCard(kind, card.id, card, true);
  }
}
addCustom('site_themes', import.meta.glob('../data/customThemes/*.json', { eager: true }));
addCustom('site_domains', import.meta.glob('../data/customDomains/*.json', { eager: true }));

/** Ids que o Datasworn 0.0.10 cita, mas que existem com outro nome. */
const ALIASES: Record<string, string> = {
  'starforged/oracles/factions/legacy': 'starforged/oracles/factions/name/legacy',
  'starforged/oracles/factions/affiliation': 'starforged/oracles/factions/name/affiliation',
  'starforged/oracles/factions/identity': 'starforged/oracles/factions/name/identity',
  'classic/oracles/character/disposition': 'delve/oracles/character/disposition',
  'classic/oracles/trap/event': 'delve/oracles/trap/trap',
  'delve/oracles/trap/event': 'delve/oracles/trap/trap',
  'classic/oracles/trap/component': 'delve/oracles/trap/component',
  // Estes movimentos são só "role nesta tabela": o link rola direto.
  'delve/moves/delve/reveal_a_danger': 'delve/oracles/moves/reveal_a_danger',
  'delve/moves/delve/find_an_opportunity': 'delve/oracles/moves/find_an_opportunity',
  'classic/moves/fate/ask_the_oracle': 'classic/collections/oracles/moves/ask_the_oracle',
};

/** Encontra o id real de um link. `from` desfaz ambiguidade entre tabelas. */
export function resolveId(id: string, from?: string): string | null {
  // No gerador de nome de sítio, "Caverna" pede um nome, não a carta de domínio.
  if (from === 'delve/oracles/site_name/place') {
    const named = `delve/oracles/site_name/place/${id.split('/').pop()}`;
    if (nodes.has(named)) return named;
  }
  if (ALIASES[id]) return ALIASES[id];
  if (nodes.has(id) || references.has(id)) return id;
  const asCollection = id.replace('/oracles/', '/collections/oracles/');
  return nodes.has(asCollection) ? asCollection : null;
}

export function getTable(id: string): TableNode {
  const node = nodes.get(id);
  if (node?.kind !== 'table') throw new Error(`Oracle table not found: ${id}`);
  return node;
}

/** Troca uma coleção por região pela tabela da região atual. */
export function forRegion(id: string, region: Region): string {
  const node = nodes.get(id);
  if (node?.kind !== 'collection' || !node.byRegion) return id;
  return node.children.find((c) => c.endsWith(`/${region}`)) ?? id;
}
