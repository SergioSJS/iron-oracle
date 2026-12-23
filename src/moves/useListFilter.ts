import { useState } from 'react';
import type { GameMode, Language } from '../engine/types';
import { moveOf } from './content';

/** A lista em que se está: categoria, favoritos ou tudo. Abrir um movimento não a troca. */
export function useListFilter(game: GameMode, id: string | undefined, lang: Language) {
  const move = id ? moveOf(game, id, lang) : undefined;
  const [filter, setFilter] = useState(move ? move.categoryId : id);
  if (!move && filter !== id) setFilter(id);
  return filter;
}
