import { ALL_STATS, CORE_STATS, MOMENTUM, SCORE_MAX } from '../engine/action';
import type { Stat } from '../engine/action';
import type { GameMode } from '../engine/types';
import { readStored, usePersisted } from './persisted';

type Numbers = Partial<Record<Stat, number>>;
interface Sheet {
  stats: Numbers;
  momentum: number;
}
type Sheets = Record<GameMode, Sheet>;

const clamp = (v: unknown, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, Math.round(v))) : null);

export const parseStats = (v: unknown): Numbers =>
  Object.fromEntries(ALL_STATS.flatMap((s) => {
    const n = clamp((v as Numbers | null)?.[s], 0, SCORE_MAX);
    return n === null ? [] : [[s, n]];
  }));
export const parseMomentum = (v: unknown) => clamp(v, MOMENTUM.min, MOMENTUM.max);

const parseSheet = (v: unknown): Sheet => {
  const raw = v as Partial<Sheet> | null | undefined;
  return { stats: parseStats(raw?.stats), momentum: parseMomentum(raw?.momentum) ?? MOMENTUM.reset };
};
const parse = (v: unknown): Sheets | null => {
  const raw = v as Partial<Sheets> | null;
  return raw && typeof raw === 'object' ? { ironsworn: parseSheet(raw.ironsworn), starforged: parseSheet(raw.starforged) } : null;
};

/** O Pocket Moves mora no mesmo domínio: na primeira vez, traz os valores que já existem lá. */
const imported = (game: GameMode): Sheet => ({
  stats: readStored(`pocket-moves:stat-values:${game}`, parseStats, {}),
  momentum: readStored(`pocket-moves:momentum:${game}`, parseMomentum, MOMENTUM.reset),
});

/** Só os números que a rolagem usa, por jogo. Não é uma ficha de personagem. */
export function useCharacter(game: GameMode) {
  const [sheets, setSheets] = usePersisted<Sheets>('character', parse, { ironsworn: imported('ironsworn'), starforged: imported('starforged') });
  const sheet = sheets[game];
  const edit = (fn: (s: Sheet) => Sheet) => setSheets((prev) => ({ ...prev, [game]: fn(prev[game]) }));
  return {
    momentum: sheet.momentum,
    /** Sem valor salvo: 1 para atributo, 5 para condição, como em um personagem novo. */
    valueOf: (stat: Stat) => sheet.stats[stat] ?? ((CORE_STATS as readonly Stat[]).includes(stat) ? 1 : 5),
    setStat: (stat: Stat, value: number) => edit((s) => ({ ...s, stats: { ...s.stats, [stat]: value } })),
    setMomentum: (momentum: number) => edit((s) => ({ ...s, momentum })),
  };
}

export type Character = ReturnType<typeof useCharacter>;
