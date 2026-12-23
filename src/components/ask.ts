import { getTable } from '../engine/data';
import type { GameMode } from '../engine/types';

const ODDS = ['almost_certain', 'likely', 'fifty_fifty', 'unlikely', 'small_chance'];

const build = (ruleset: 'classic' | 'starforged') =>
  ODDS.map((k) => {
    const id = `${ruleset}/oracles/moves/ask_the_oracle/${k}`;
    const row = getTable(id).rows.find((r) => r.text === 'Yes')!;
    return { id, yes: row.max! - row.min! + 1 };
  });

export const ASK: Record<GameMode, Array<{ id: string; yes: number }>> = { ironsworn: build('classic'), starforged: build('starforged') };
