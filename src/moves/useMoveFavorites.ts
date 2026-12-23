import type { GameMode } from '../engine/types';
import { readStored, usePersisted } from '../state/persisted';
import { moveOf } from './content';

const parse = (v: unknown): string[] =>
  (Array.isArray(v) ? v : []).filter((k): k is string => {
    const m = typeof k === 'string' && /^(ironsworn|starforged):(.+)$/.exec(k);
    return !!m && !!moveOf(m[1] as GameMode, m[2], 'en');
  });

/** Favoritos do módulo. O Pocket Moves mora no mesmo domínio: na primeira vez, traz os que já existem lá. */
export function useMoveFavorites(game: GameMode) {
  const [keys, setKeys] = usePersisted<string[]>('move-favorites', parse, readStored('pocket-moves:favorites', parse, []));
  return {
    isFavorite: (id: string) => keys.includes(`${game}:${id}`),
    toggle: (id: string) => {
      const key = `${game}:${id}`;
      setKeys((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
    },
  };
}

export type MoveFavorites = ReturnType<typeof useMoveFavorites>;
