import type { GameMode, Language } from '../engine/types';
import ironswornEn from './data/en/ironsworn.json';
import starforgedEn from './data/en/starforged.json';
import ironswornPt from './data/pt/ironsworn.json';
import starforgedPt from './data/pt/starforged.json';

// Conteúdo vindo do iron-moves, no mesmo formato. Só este módulo o carrega.

export interface Move {
  id: string;
  categoryId: string;
  title: string;
  tag?: string;
  trigger: string;
  rollOptions?: string[];
  bullets?: string[];
  outcomes: Partial<Record<Outcome, string>>;
  tables?: Array<{ headers: string[]; rows: string[][] }>;
  sidebars?: Array<{ title?: string; body: string }>;
}

export interface Category {
  id: string;
  name: string;
  color: string;
}

export type Outcome = 'hit' | 'strongHit' | 'weakHit' | 'miss';
export const OUTCOMES: Outcome[] = ['hit', 'strongHit', 'weakHit', 'miss'];

interface Content {
  categories: Category[];
  moves: Move[];
}

const content: Record<Language, Record<GameMode, Content>> = {
  en: { ironsworn: ironswornEn, starforged: starforgedEn },
  pt: { ironsworn: ironswornPt, starforged: starforgedPt },
};

/** Ocupa o lugar de uma categoria no endereço: #/moves/ironsworn/favorites. */
export const FAVORITES = 'favorites';

const DELVE = new Set(['delve-moves', 'failure-moves', 'threat-moves', 'rarity-moves']);

/** Nome curto: "Combat Moves" vira "Combat", como o português já traz. */
const short = (name: string) => name.replace(/\s+moves$/i, '');

export function categoriesOf(game: GameMode, delve: boolean, lang: Language): Category[] {
  return content[lang][game].categories
    .filter((c) => delve || game !== 'ironsworn' || !DELVE.has(c.id))
    .map((c) => ({ ...c, name: short(c.name) }));
}

export const movesOf = (game: GameMode, lang: Language) => content[lang][game].moves;
export const moveOf = (game: GameMode, id: string, lang: Language) => movesOf(game, lang).find((m) => m.id === id);

/** `{move:id}` vira link no formato que o RichText já entende. */
export const linked = (text: string, game: GameMode, lang: Language) =>
  text.replace(/\{move:([a-z0-9-]+)\}/g, (_, id: string) => `[${moveOf(game, id, lang)?.title ?? id}](move:${id})`);

/** Texto corrido, sem marcação, para busca e prévia. */
export const plainText = (text: string, game: GameMode, lang: Language) =>
  linked(text, game, lang).replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/\*+/g, '');
