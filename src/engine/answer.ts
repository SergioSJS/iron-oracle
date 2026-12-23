import { getTable } from './data';
import { rowFor } from './roll';
import type { RollNode } from './types';

/** Resposta de Consultar o Oráculo, com os dois dados do d100: iguais, é duplicata. */
export function answerOf(node: RollNode): { yes: boolean; digits: [number, number] } | null {
  if (!node.id.includes('/ask_the_oracle/') || node.roll === undefined) return null;
  return { yes: rowFor(getTable(node.id), node.row)?.text === 'Yes', digits: [Math.floor(node.roll / 10) % 10, node.roll % 10] };
}
