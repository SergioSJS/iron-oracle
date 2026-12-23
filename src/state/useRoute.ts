import { useSyncExternalStore } from 'react';
import type { GameMode } from '../engine/types';

/**
 * Telas no hash da URL: o botão voltar funciona e o link serve para compartilhar.
 * Movimento leva o jogo no endereço; o id de um oráculo já diz de que jogo ele é.
 */
export type Route =
  | { view: 'home' | 'favorites' | 'results' | 'site' }
  | { view: 'oracle'; id: string }
  | { view: 'moves'; game: GameMode; id?: string };

const subscribe = (fn: () => void) => {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
};

export function parseRoute(hash: string): Route {
  let path = hash.replace(/^#\/?/, '');
  try {
    path = decodeURIComponent(path);
  } catch {
    // Link cortado no meio de um %XX: segue com o texto como veio.
  }
  path = path.replace(/\/+$/, '');
  if (path === 'favorites' || path === 'results' || path === 'site') return { view: path };
  const move = /^moves\/(ironsworn|starforged)(?:\/([^/]+))?$/.exec(path);
  if (move) return { view: 'moves', game: move[1] as GameMode, id: move[2] };
  if (path.startsWith('t/')) return { view: 'oracle', id: path.slice(2) };
  return { view: 'home' };
}

export const hrefFor = (route: Route) => {
  if (route.view === 'home') return '#/';
  if (route.view === 'oracle') return `#/t/${route.id}`;
  if (route.view === 'moves') return `#/moves/${route.game}${route.id ? `/${route.id}` : ''}`;
  return `#/${route.view}`;
};

export const go = (route: Route) => {
  window.location.hash = hrefFor(route);
};

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash));
}
