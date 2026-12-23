import { forRegion, getTable, nodes, siteDomains, siteThemes } from './data';
import { rollTable, rowFor } from './roll';
import type { GameMode, RollContext, RollNode } from './types';

/**
 * Atalhos que rolam um conjunto. Cada passo enxerga o que já saiu, então a
 * classe do planeta escolhe as tabelas do planeta, a localização escolhe o
 * tipo de ruína etc.
 */
export interface Recipe {
  id: string;
  game: GameMode;
  delve?: boolean;
  run: (ctx: RollContext) => RollNode[];
}

const sf = (path: string) => `starforged/oracles/${path}`;
const is = (path: string) => `classic/oracles/${path}`;
const dv = (path: string) => `delve/oracles/${path}`;
const col = (path: string) => `starforged/collections/oracles/${path}`;

const all = (ctx: RollContext, ids: string[]) => ids.map((id) => rollTable(forRegion(id, ctx.region), ctx));
const group = (id: string, children: RollNode[]): RollNode => ({ id, children });
/** Posição da linha sorteada na tabela: liga tabelas pela ordem, não pelo texto. */
const indexOf = (node: RollNode) => {
  const rows = getTable(node.id).rows.filter((r) => r.min != null);
  return rows.indexOf(rowFor(getTable(node.id), node.row)!);
};
const pick = <T,>(ctx: RollContext, list: T[]) => list[Math.floor((ctx.random ?? Math.random)() * list.length)];

const PLANETS = ['desert', 'furnace', 'grave', 'ice', 'jovian', 'jungle', 'ocean', 'rocky', 'shattered', 'tainted', 'vital'];
const THEMES = ['chaotic', 'fortified', 'haunted', 'infested', 'inhabited', 'mechanical', 'ruined', 'sacred'];
const ENVIRONMENTS = ['space', 'interior', 'land', 'liquid', 'air'];

const planet = (ctx: RollContext, name: string) =>
  all(ctx, [
    ...['name', 'observed_from_space', 'feature', 'atmosphere'].map((k) => sf(`planets/${name}/${k}`)),
    col(`planets/${name}/settlements`),
    sf(`planets/${name}/life`),
    ...(name === 'vital' ? [sf('planets/vital/diversity')] : []),
  ]);

const zone = (ctx: RollContext, name: string) => all(ctx, [sf(`derelicts/${name}/area`), sf(`derelicts/${name}/feature`)]);

const theme = (ctx: RollContext, name: string) =>
  all(ctx, ['feature', 'peril', 'opportunity'].map((k) => sf(`location_themes/${name}/${k}`)));

const starship = (ctx: RollContext) =>
  all(ctx, [sf('starships/starship_name'), sf('starships/type'), sf('starships/first_look'), sf('starships/initial_contact'), col('starships/mission')]);

const settlement = (ctx: RollContext) =>
  all(ctx, [
    ...['name', 'location', 'first_look'].map((k) => sf(`settlements/${k}`)),
    col('settlements/population'),
    ...['initial_contact', 'authority', 'projects', 'trouble'].map((k) => sf(`settlements/${k}`)),
  ]);

const derelict = (ctx: RollContext) => {
  const location = rollTable(sf('derelicts/location'), ctx);
  const type = rollTable(sf(`derelicts/type/${['planetside', 'orbital', 'deep_space'][indexOf(location)]}`), ctx);
  const zones = sf(`derelicts/zones/${['starship', 'settlement'][indexOf(type)]}`);
  return [
    location,
    type,
    ...all(ctx, [sf('derelicts/condition'), sf('derelicts/outer_first_look'), sf('derelicts/inner_first_look'), zones]),
  ];
};

const creature = (ctx: RollContext) => {
  const environment = rollTable(sf('creatures/environment'), ctx);
  return [
    environment,
    ...all(ctx, [
      sf('creatures/scale'),
      sf(`creatures/basic_form/${ENVIRONMENTS[indexOf(environment)]}`),
      sf('creatures/first_look'),
      sf('creatures/encountered_behavior'),
    ]),
  ];
};

const faction = (ctx: RollContext) => {
  // A linha do tipo já puxa a tabela certa: Domínio, Guilda ou Grupo Marginalizado.
  const type = rollTable(sf('factions/type'), ctx);
  return [
    type,
    ...(indexOf(type) === 0 ? all(ctx, [sf('factions/dominion_leadership')]) : []),
    ...all(ctx, ['influence', 'name/template', 'projects', 'quirks', 'rumors'].map((k) => sf(`factions/${k}`))),
  ];
};

const vault = (ctx: RollContext) =>
  all(ctx, ['location', 'scale', 'form', 'shape', 'material', 'outer_first_look'].map((k) => sf(`vaults/${k}`)));

const planetAny = (ctx: RollContext) => {
  const cls = rollTable(sf('planets/class'), ctx);
  return [cls, ...planet(ctx, PLANETS[indexOf(cls)])];
};

const ironlander = (ctx: RollContext) => rollTable(is(`name/ironlander/${pick(ctx, ['a', 'b'])}`), ctx);

export const recipes: Recipe[] = [
  // Uma cena pronta para interpretar: quem, onde, o que move e o que complica.
  { id: 'is-spark', game: 'ironsworn', run: (c) => all(c, [is('character/descriptor'), is('character/role'), is('place/location'), is('action_and_theme/action'), is('action_and_theme/theme'), is('turning_point/major_plot_twist')]) },
  { id: 'is-action-theme', game: 'ironsworn', run: (c) => all(c, [is('action_and_theme/action'), is('action_and_theme/theme')]) },
  { id: 'is-character', game: 'ironsworn', run: (c) => [ironlander(c), ...all(c, ['role', 'goal', 'descriptor'].map((k) => is(`character/${k}`)))] },
  { id: 'is-place', game: 'ironsworn', run: (c) => all(c, ['region', 'location', 'descriptor'].map((k) => is(`place/${k}`))) },
  { id: 'is-coast', game: 'ironsworn', run: (c) => all(c, [is('place/coastal_waters_location'), is('place/descriptor')]) },
  {
    id: 'is-settlement',
    game: 'ironsworn',
    run: (c) => [
      group('classic/collections/oracles/settlement/quick_name', all(c, [is('settlement/quick_name/prefix'), is('settlement/quick_name/suffix')])),
      ...all(c, [is('settlement/trouble')]),
    ],
  },
  { id: 'dv-site', game: 'ironsworn', delve: true, run: (c) => all(c, [dv('site_name/format'), dv('site_nature/theme'), dv('site_nature/domain')]) },
  { id: 'dv-feature', game: 'ironsworn', delve: true, run: (c) => all(c, [dv('feature/aspect'), dv('feature/focus')]) },
  { id: 'dv-monstrosity', game: 'ironsworn', delve: true, run: (c) => all(c, ['size', 'primary_form', 'characteristics', 'abilities'].map((k) => dv(`monstrosity/${k}`))) },
  { id: 'dv-trap', game: 'ironsworn', delve: true, run: (c) => all(c, [dv('trap/trap'), dv('trap/component')]) },
  { id: 'dv-combat', game: 'ironsworn', delve: true, run: (c) => all(c, [dv('combat_event/method'), dv('combat_event/target')]) },
  { id: 'dv-character', game: 'ironsworn', delve: true, run: (c) => all(c, [dv('character/disposition'), dv('character/activity')]) },
  { id: 'dv-threat', game: 'ironsworn', delve: true, run: (c) => all(c, [dv('threat/category')]) },

  { id: 'sf-spark', game: 'starforged', run: (c) => all(c, [sf('characters/first_look'), sf('characters/role'), sf('location_themes/type'), sf('core/action'), sf('core/theme'), sf('misc/story_complication')]) },
  { id: 'sf-action-theme', game: 'starforged', run: (c) => all(c, [sf('core/action'), sf('core/theme')]) },
  { id: 'sf-descriptor-focus', game: 'starforged', run: (c) => all(c, [sf('core/descriptor'), sf('core/focus')]) },
  {
    id: 'sf-character',
    game: 'starforged',
    run: (c) => [
      group(col('characters/name'), all(c, ['given', 'callsign', 'family_name'].map((k) => sf(`characters/name/${k}`)))),
      ...all(c, ['first_look', 'initial_disposition', 'role', 'goal'].map((k) => sf(`characters/${k}`))),
    ],
  },
  { id: 'sf-planet', game: 'starforged', run: planetAny },
  { id: 'sf-settlement', game: 'starforged', run: settlement },
  { id: 'sf-starship', game: 'starforged', run: starship },
  { id: 'sf-derelict', game: 'starforged', run: derelict },
  { id: 'sf-vault', game: 'starforged', run: vault },
  { id: 'sf-creature', game: 'starforged', run: creature },
  { id: 'sf-faction', game: 'starforged', run: faction },
  {
    id: 'sf-location-theme',
    game: 'starforged',
    run: (c) => {
      const type = rollTable(sf('location_themes/type'), c);
      return [type, ...theme(c, THEMES[indexOf(type)])];
    },
  },
  {
    id: 'sf-sector',
    game: 'starforged',
    run: (c) => [
      group(col('space/sector_name'), all(c, [sf('space/sector_name/prefix'), sf('space/sector_name/suffix')])),
      ...all(c, [sf('campaign_launch/sector_trouble')]),
    ],
  },
  { id: 'sf-sighting', game: 'starforged', run: (c) => all(c, [col('space/sighting')]) },
];

const byId = new Map(recipes.map((r) => [r.id, r]));

export function runRecipe(id: string, ctx: RollContext): RollNode | null {
  const recipe = byId.get(id);
  return recipe ? { id: `recipe:${id}`, children: recipe.run(ctx) } : null;
}

/** O que rolar quando um link aponta para uma coleção inteira. */
export function recipeForCollection(id: string): ((ctx: RollContext) => RollNode[]) | null {
  const path = id.replace(/^starforged\/collections\/oracles\//, '');
  const [head, tail] = path.split('/');
  if (head === 'planets' && PLANETS.includes(tail) && path.split('/').length === 2) return (c) => planet(c, tail);
  if (head === 'location_themes' && THEMES.includes(tail)) return (c) => theme(c, tail);
  if (head === 'derelicts' && nodes.has(sf(`derelicts/${tail}/area`))) return (c) => zone(c, tail);
  switch (path) {
    case 'planets': return planetAny;
    case 'settlements': return settlement;
    case 'starships': return starship;
    case 'derelicts': return derelict;
    case 'creatures': return creature;
    case 'factions': return faction;
    case 'vaults': return vault;
    case 'vaults/interior': return (c) => all(c, [sf('vaults/interior/first_look'), sf('vaults/interior/feature')]);
    case 'vaults/sanctum': return (c) => all(c, [sf('vaults/sanctum/purpose'), sf('vaults/sanctum/feature')]);
    default: return null;
  }
}

export const randomSiteKeys = (ctx: RollContext) => ({
  theme: pick(ctx, [...siteThemes.keys()]),
  domain: pick(ctx, [...siteDomains.keys()]),
});
