import type { GameMode } from '../engine/types';
import { useI18n } from '../i18n/context';
import { CategoryLinks } from './CategoryLinks';
import { categoriesOf } from './content';
import { useListFilter } from './useListFilter';

/** Categorias na lateral do desktop. Em tela menor, elas abrem a lista. */
export default function MovesNav({ game, delve, id }: { game: GameMode; delve: boolean; id?: string }) {
  const { lang } = useI18n();
  const current = useListFilter(game, id, lang);
  return <CategoryLinks all game={game} categories={categoriesOf(game, delve, lang)} current={current} />;
}
