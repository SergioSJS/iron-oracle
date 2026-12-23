import { FaBookOpen, FaStar } from 'react-icons/fa';
import { TileLinks } from '../components/TileLinks';
import type { Tile } from '../components/TileLinks';
import { FAVORITES_COLOR, HOME_COLOR } from '../components/tint';
import type { GameMode } from '../engine/types';
import { useI18n } from '../i18n/context';
import { hrefFor } from '../state/useRoute';
import { CategoryIcon } from './CategoryIcon';
import { FAVORITES } from './content';
import type { Category } from './content';

/** Todos, Favoritos e as categorias. */
export function CategoryLinks({ game, categories, current, all }: { game: GameMode; categories: Category[]; current?: string; all?: boolean }) {
  const { t } = useI18n();
  const tile = (id: string | undefined, rest: Pick<Tile, 'name' | 'icon' | 'color'>): Tile => ({ ...rest, href: hrefFor({ view: 'moves', game, id }), current: current === id });
  return (
    <TileLinks
      tiles={[
        ...(all ? [tile(undefined, { name: t('moves.all'), icon: <FaBookOpen className="category-icon" aria-hidden />, color: HOME_COLOR })] : []),
        tile(FAVORITES, { name: t('home.favorites'), icon: <FaStar className="category-icon" aria-hidden />, color: FAVORITES_COLOR }),
        ...categories.map((c) => tile(c.id, { name: c.name, icon: <CategoryIcon id={c.id} />, color: c.color })),
      ]}
    />
  );
}
