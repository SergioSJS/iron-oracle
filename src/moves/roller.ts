import type { ActionRequest } from '../engine/action';
import type { LogEntry } from '../engine/types';
import type { Character } from '../state/useCharacter';

/** O que o app empresta ao módulo para rolar. Dados, diário e folha de resultado são dele. */
export interface Roller {
  character: Character;
  /** Resultado à mostra, para o movimento destacar onde caiu. */
  latest?: LogEntry;
  onRoll: (request: ActionRequest) => void;
  onOracle: (id: string) => void;
}
