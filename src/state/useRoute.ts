import { useSyncExternalStore } from 'react';

/** Telas no hash da URL: o botão voltar do celular funciona. */
export type Route = { view: 'home' | 'results' | 'site' } | { view: 'oracle'; id: string };

const subscribe = (fn: () => void) => {
  window.addEventListener('hashchange', fn);
  return () => window.removeEventListener('hashchange', fn);
};

export function parseRoute(hash: string): Route {
  const path = decodeURIComponent(hash.replace(/^#\/?/, ''));
  if (path === 'results' || path === 'site') return { view: path };
  if (path.startsWith('t/')) return { view: 'oracle', id: path.slice(2) };
  return { view: 'home' };
}

export const hrefFor = (route: Route) => (route.view === 'home' ? '#/' : route.view === 'oracle' ? `#/t/${route.id}` : `#/${route.view}`);

export const go = (route: Route) => {
  window.location.hash = hrefFor(route);
};

export function useRoute(): Route {
  return parseRoute(useSyncExternalStore(subscribe, () => window.location.hash));
}
