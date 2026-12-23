import type { OracleTranslationsMap } from './types';
import { delveTranslations } from './delve';
import { ironswornTranslations } from './ironsworn';
import { starforgedTranslations } from './starforged';

/** Português; o inglês vem direto do Datasworn. */
export const oracleTranslations: OracleTranslationsMap = {
  ...ironswornTranslations,
  ...delveTranslations,
  ...starforgedTranslations,
};
