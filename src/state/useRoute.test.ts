import { describe, expect, it } from 'vitest';
import { hrefFor, parseRoute } from './useRoute';
import type { Route } from './useRoute';

describe('routes', () => {
  it('survive a round trip through the URL', () => {
    const routes: Route[] = [
      { view: 'home' }, { view: 'favorites' }, { view: 'results' }, { view: 'site' },
      { view: 'oracle', id: 'starforged/oracles/core/action' },
      { view: 'moves', game: 'starforged', id: undefined }, { view: 'moves', game: 'ironsworn', id: 'strike' },
    ];
    for (const r of routes) expect(parseRoute(hrefFor(r))).toEqual(r);
  });
  it('opens something sensible for a damaged link', () => {
    expect(parseRoute('#/moves/ironsworn/strike/')).toEqual({ view: 'moves', game: 'ironsworn', id: 'strike' });
    expect(parseRoute('#/moves/other/strike')).toEqual({ view: 'home' });
    expect(parseRoute('#/%E0%A4%A')).toEqual({ view: 'home' });
  });
});
