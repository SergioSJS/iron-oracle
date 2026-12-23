import type { ActionRoll } from './action';

export type Language = 'pt' | 'en';
export type GameMode = 'ironsworn' | 'starforged';
export type Region = 'terminus' | 'outlands' | 'expanse';

export interface OracleRow {
  min?: number | null;
  max?: number | null;
  text: string;
  text2?: string | null;
  text_pt?: string;
  embed_table?: string | null;
  suggestions?: { oracles?: string[] } | null;
  oracle_rolls?: Array<{
    oracle: string | null;
    auto?: boolean;
    number_of_rolls?: number;
    duplicates?: 'reroll' | 'keep' | 'make_it_worse';
  }>;
}

interface NodeBase {
  id: string;
  name: string;
  game: GameMode;
  delve: boolean;
  parent: string | null;
}

export interface TableNode extends NodeBase {
  kind: 'table';
  rows: OracleRow[];
  /** Quantidade de rolagens sugerida pelo livro, ex.: "role 1 a 3 vezes". */
  recommended?: { min: number; max: number };
}

export interface CollectionNode extends NodeBase {
  kind: 'collection';
  children: string[];
  /** Filhos são variações por região (Terminal, Terras Remotas, Vastidão). */
  byRegion: boolean;
  /** Filhos são a mesma pergunta em versões: por região, ambiente, chance. */
  variants: boolean;
}

export type OracleNode = TableNode | CollectionNode;

/** Movimento ou região citado por um oráculo: leitura, não rolagem. */
export interface Reference {
  id: string;
  name: string;
  text: string;
}

/**
 * Resultado de uma rolagem. Guarda ids e números, nunca texto: o texto é
 * resolvido na hora de exibir, então trocar de idioma traduz o histórico.
 */
export interface RollNode {
  /** Id da tabela, da coleção ou `recipe:<id>`. */
  id: string;
  /** Ausente em coleções e receitas, que só agrupam. */
  roll?: number;
  /** `min` da linha sorteada, chave das traduções. */
  row?: number;
  children: RollNode[];
}

export interface OracleEntry {
  key: string;
  at: number;
  game: GameMode;
  region: Region;
  root: RollNode;
  /** Pergunta feita ao oráculo. */
  question?: string;
  /** Anotação de quem joga. */
  note?: string;
}

export interface MoveEntry {
  key: string;
  at: number;
  game: GameMode;
  roll: ActionRoll;
  note?: string;
}

/** O diário mistura oráculos e movimentos; `'roll' in entry` separa um do outro. */
export type LogEntry = OracleEntry | MoveEntry;

export type Die = (sides: number) => number | undefined;

export interface RollContext {
  region: Region;
  /** Idioma do livro que dá a numeração. Sem ele, a original em inglês. */
  lang?: Language;
  random?: () => number;
  /** Dado físico já rolado, se houver um desse tamanho sobrando. */
  die?: Die;
}
