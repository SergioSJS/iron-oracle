import type { ReactNode } from 'react';
import { tint } from './tint';

export interface Tile {
  href: string;
  name: string;
  icon: ReactNode;
  color: string;
  current?: boolean;
}

/** Peças coloridas para navegar. Grade no celular, coluna na lateral do desktop. */
export function TileLinks({ tiles }: { tiles: Tile[] }) {
  return (
    <ul className="category-links">
      {tiles.map((tile) => (
        <li key={tile.href}>
          <a className="category-link" style={tint(tile)} href={tile.href} aria-current={tile.current ? 'page' : undefined}>
            {tile.icon} <span>{tile.name}</span>
          </a>
        </li>
      ))}
    </ul>
  );
}
