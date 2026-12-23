export interface OracleTranslation {
  name?: string;
  /** Texto por linha, indexado pelo `min` da faixa. */
  rows?: Record<number, string>;
  /** Segunda coluna da linha ("Nave de ataque leve"). */
  details?: Record<number, string>;
  text?: string;
}

export type OracleTranslationsMap = Record<string, OracleTranslation>;
