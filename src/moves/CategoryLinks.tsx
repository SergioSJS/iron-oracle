import type { CSSProperties, ReactNode } from 'react';
import { FaBookOpen, FaStar } from 'react-icons/fa';
import type { GameMode } from '../engine/types';
import { useI18n } from '../i18n/context';
import { hrefFor } from '../state/useRoute';
import { CategoryIcon } from './CategoryIcon';
import { FAVORITES } from './content';
import type { Category } from './content';
import { tint } from './tint';

const ALL_TINT = { '--tint': '#4a5058' } as CSSProperties;
const FAVORITES_TINT = { '--tint': '#8a5a00' } as CSSProperties;

/** Peças coloridas: Todos, Favoritos e as categorias. Grade no celular, coluna na lateral do desktop. */
export function CategoryLinks({ game, categories, current, all }: { game: GameMode; categories: Category[]; current?: string; all?: boolean }) {
  const { t } = useI18n();
  const tile = (id: string | undefined, name: string, icon: ReactNode, style?: CSSProperties) => (
    <li key={id ?? 'all'}>
      <a className="category-link" style={style} href={hrefFor({ view: 'moves', game, id })} aria-current={current === id ? 'page' : undefined}>
        {icon} <span>{name}</span>
      </a>
    </li>
  );
  return (
    <ul className="category-links">
      {all && tile(undefined, t('moves.all'), <FaBookOpen className="category-icon" aria-hidden />, ALL_TINT)}
      {tile(FAVORITES, t('home.favorites'), <FaStar className="category-icon" aria-hidden />, FAVORITES_TINT)}
      {categories.map((c) => tile(c.id, c.name, <CategoryIcon id={c.id} />, tint(c)))}
    </ul>
  );
}
