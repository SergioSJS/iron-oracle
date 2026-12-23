import { describe, expect, it } from 'vitest';
import { oracleTranslations } from '../i18n/oracleTranslations';
import { delveDangerTranslations, delveFeatureTranslations } from '../i18n/oracleTranslations/delveFeatures';
import { referenceTranslations } from '../i18n/oracleTranslations/references';
import { strings } from '../i18n/strings';
import { REGIONS, nodes, references, resolveId, siteDomains, siteThemes } from './data';
import { outcomeOf } from './action';
import { STATS, delveTheDepths, rollDanger, rollFeature } from './delve';
import type { Site } from './delve';
import { numbered, rangeOf } from './numbering';
import { recipes, runRecipe } from './recipes';
import { appendAt, diceNeeded, linksIn, rollAny, rollTable, rowFor, updateAt, isSet } from './roll';
import { search } from './search';
import { cardName, cardText, plain, resultText, rowDetail, rowText, toJournal, toPlainText } from './text';
import type { RollNode, TableNode } from './types';

const tables = [...nodes.values()].filter((n): n is TableNode => n.kind === 'table');
const book = tables.filter((t) => !t.id.startsWith('delve/site_'));
const flat = (n: RollNode): RollNode[] => [n, ...n.children.flatMap(flat)];
/** Gerador determinístico, para o teste falhar sempre do mesmo jeito. */
const seeded = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) % 4294967296;
  return seed / 4294967296;
};

describe('translations', () => {
  it('covers every oracle name and every rollable row', () => {
    const missing: string[] = [];
    for (const n of nodes.values()) {
      if (n.id.startsWith('delve/site_')) continue;
      if (!oracleTranslations[n.id]?.name) missing.push(n.id);
      if (n.kind === 'table') for (const r of n.rows) if (r.min != null && !oracleTranslations[n.id]?.rows?.[r.min]) missing.push(`${n.id}#${r.min}`);
    }
    expect(missing).toEqual([]);
  });

  it('has no translation for a row or table that does not exist', () => {
    const orphans = Object.entries(oracleTranslations).flatMap(([id, t]) => {
      if (id.startsWith('delve/site_')) return nodes.has(id) ? [] : [id];
      const node = nodes.get(id);
      if (!node) return [id];
      return [...Object.keys(t.rows ?? {}), ...Object.keys(t.details ?? {})].filter((min) => node.kind !== 'table' || !rowFor(node, Number(min))).map((min) => `${id}#${min}`);
    });
    expect(orphans).toEqual([]);
  });

  it('keeps in Portuguese the same links as the original row', () => {
    const ids = (s: string) => linksIn(s).map((l) => l.target).sort();
    // Nomes compostos de sítio trocam a ordem e às vezes os campos da frase.
    for (const t of book.filter((b) => b.id !== 'delve/oracles/site_name/format')) {
      for (const r of t.rows) if (r.min != null) expect(ids(rowText(t.id, r, 'pt')), `${t.id}#${r.min}`).toEqual(ids(r.text));
    }
  });

  it('leaves no layout residue from the book', () => {
    for (const [id, t] of Object.entries(oracleTranslations)) {
      for (const s of [t.name ?? '', ...Object.values(t.rows ?? {}), ...Object.values(t.details ?? {})]) {
        expect(s, id).not.toMatch(/>|--|\s{2}|licenciado|(?<!veja \d*)\d+–\d+|^\s|\s$|\w- \w/i);
      }
    }
  });

  it('covers every site card and every reference linked from a row', () => {
    for (const card of [...siteThemes.values(), ...siteDomains.values()]) {
      if (card.custom) continue;
      expect(oracleTranslations[card.id]?.name, card.id).toBeTruthy();
      expect(cardText(card, 'pt')).not.toBe(card.text);
      expect(cardName(card, 'en')).toBe(card.name);
      for (const f of card.features) expect(delveFeatureTranslations[f.text], f.text).toBeTruthy();
      for (const d of card.dangers) expect(delveDangerTranslations[d.text], d.text).toBeTruthy();
    }
    for (const t of book) for (const r of t.rows) for (const l of linksIn(r.text)) {
      const id = resolveId(l.target, t.id);
      if (id && references.has(id)) expect(referenceTranslations[id], id).toBeTruthy();
    }
  });

  it('names every recipe in both languages', () => {
    for (const r of recipes) for (const lang of ['pt', 'en'] as const) expect(strings[lang]).toHaveProperty([`recipe.${r.id}`]);
  });
});

describe('links', () => {
  it('every link and suggestion in every row leads somewhere', () => {
    const dead: string[] = [];
    for (const t of tables) for (const r of t.rows) {
      const targets = [...linksIn(r.text), ...linksIn(rowDetail(t.id, r, 'en'))].map((l) => l.target);
      for (const o of r.oracle_rolls ?? []) if (o.oracle) targets.push(o.oracle);
      targets.push(...(r.suggestions?.oracles ?? []));
      for (const target of targets) {
        const id = resolveId(target, t.id);
        if (!id || (!references.has(id) && !rollAny(target, { region: 'terminus' }, t.id))) dead.push(`${t.id}: ${target}`);
      }
    }
    expect(dead).toEqual([]);
  });

  it('a link to a collection always rolls something', () => {
    for (const n of nodes.values()) {
      if (n.kind !== 'collection') continue;
      for (const region of REGIONS) {
        const node = rollAny(n.id, { region })!;
        const rollable = n.byRegion || n.children.some((c) => nodes.get(c)?.kind === 'table');
        if (rollable) expect(flat(node).some((x) => x.roll !== undefined), n.id).toBe(true);
      }
    }
  });

  it('resolves a site place to a name table, and a site domain to its card', () => {
    expect(resolveId('delve/site_domains/barrow', 'delve/oracles/site_name/place')).toBe('delve/oracles/site_name/place/barrow');
    expect(resolveId('delve/site_domains/barrow', 'delve/oracles/site_nature/domain')).toBe('delve/site_domains/barrow');
  });
});

describe('rolling', () => {
  it('always lands inside the range of a real row', () => {
    const random = seeded(7);
    for (const t of tables) for (let i = 0; i < 40; i++) {
      for (const n of flat(rollTable(t.id, { region: 'outlands', random }))) {
        const row = rowFor(nodes.get(n.id) as TableNode, n.row)!;
        expect(n.roll).toBeGreaterThanOrEqual(row.min!);
        expect(n.roll).toBeLessThanOrEqual(row.max ?? row.min!);
        expect(resultText(n, 'pt')).not.toBe('');
      }
    }
  });

  it('rolls again when the row says to roll twice, without repeating', () => {
    let checked = 0;
    for (const t of book) for (const r of t.rows) {
      const rule = r.oracle_rolls?.find((o) => o.oracle === null);
      if (r.min == null || !rule) continue;
      const high = Math.max(...t.rows.map((x) => x.max ?? 0));
      const low = Math.min(...t.rows.map((x) => x.min ?? Infinity));
      const rest = seeded(r.min);
      let first = true;
      const random = () => (first ? ((first = false), (r.min! - low + 0.5) / (high - low + 1)) : rest());
      const node = rollTable(t.id, { region: 'terminus', random });
      expect(node.row, t.id).toBe(r.min);
      expect(node.children, t.id).toHaveLength(rule.number_of_rolls!);
      expect(node.children.map((c) => c.row)).not.toContain(r.min);
      if (rule.duplicates === 'reroll') expect(new Set(node.children.map((c) => c.row)).size).toBe(node.children.length);
      checked++;
    }
    expect(checked).toBeGreaterThan(50);
  });

  it('uses the chosen region', () => {
    for (const region of REGIONS) {
      const ids = flat(runRecipe('sf-starship', { region })!).map((n) => n.id);
      expect(ids).toContain(`starforged/oracles/starships/mission/${region}`);
    }
  });

  it('recipes stay consistent with what they rolled first', () => {
    for (let seed = 1; seed <= 150; seed++) {
      const ctx = { region: 'expanse' as const, random: seeded(seed) };
      const enText = (n: RollNode) => plain(rowText(n.id, rowFor(nodes.get(n.id) as TableNode, n.row)!, 'en')).toLowerCase();

      const theme = runRecipe('sf-location-theme', ctx)!.children;
      expect(theme[1].id).toContain(`/location_themes/${enText(theme[0])}/`);
      const planet = runRecipe('sf-planet', ctx)!.children;
      expect(planet[1].id).toContain(`/planets/${enText(planet[0]).replace(' world', '')}/`);
      const creature = runRecipe('sf-creature', ctx)!.children;
      expect(creature[2].id).toMatch(new RegExp(`/basic_form/${enText(creature[0])}$`));
      const [place, type, , , , zone] = runRecipe('sf-derelict', ctx)!.children;
      expect(type.id).toMatch(new RegExp(`/${enText(place).replace(' ', '_')}$`));
      expect(zone.id).toContain(enText(type));
      const faction = runRecipe('sf-faction', ctx)!.children[0];
      expect(faction.children[0].id).toMatch(new RegExp(`/${enText(faction).replace(' ', '_')}$`));
    }
  });

  it('every recipe runs in every region and reads well in both languages', () => {
    for (const r of recipes) for (const region of REGIONS) for (let seed = 1; seed < 25; seed++) {
      const node = runRecipe(r.id, { region, random: seeded(seed) })!;
      for (const lang of ['pt', 'en'] as const) expect(toPlainText(node, lang), r.id).not.toMatch(/undefined|\(id:|starforged\/|classic\/|delve\/|recipe\./);
    }
  });

  it('composes names with the noun first in Portuguese', () => {
    const id = 'classic/collections/oracles/settlement/quick_name';
    const table = (k: string) => nodes.get(`classic/oracles/settlement/quick_name/${k}`) as TableNode;
    const child = (k: string, en: string): RollNode => {
      const row = table(k).rows.find((x) => x.text === en)!;
      return { id: table(k).id, roll: row.min!, row: row.min!, children: [] };
    };
    const node = { id, children: [child('prefix', 'Wolf'), child('suffix', 'ford')] };
    expect(resultText(node, 'en')).toBe('Wolfford');
    expect(resultText(node, 'pt')).toBe('Vau do Lobo');
  });

  it('keeps a followed collection link readable', () => {
    const table = nodes.get('starforged/oracles/settlements/first_look') as TableNode;
    const row = table.rows.find((r) => r.text.includes('['))!;
    const node: RollNode = { id: table.id, roll: row.min!, row: row.min!, children: [] };
    const before = resultText(node, 'pt');
    node.children.push(rollAny(linksIn(row.text)[0].target, { region: 'terminus' }, table.id)!);
    expect(resultText(node, 'pt')).toBe(before);
  });

  it('edits only the node at the path', () => {
    const leaf = (row: number): RollNode => ({ id: 'classic/oracles/action_and_theme/action', roll: row, row, children: [] });
    const root = { ...leaf(1), children: [leaf(2), leaf(3)] };
    expect(appendAt(root, [1], leaf(4)).children[1].children).toHaveLength(1);
    expect(updateAt(root, [0], () => null)!.children.map((c) => c.row)).toEqual([3]);
    expect(updateAt(root, [], () => null)).toBeNull();
  });
});

describe('delve', () => {
  const site: Site = { theme: 'ancient', domain: 'barrow', rank: 'dangerous', progress: 0 };

  it('needs to beat, not tie, each challenge die', () => {
    expect(outcomeOf(6, [5, 5])).toBe('strong_hit');
    expect(outcomeOf(6, [6, 5])).toBe('weak_hit');
    expect(outcomeOf(6, [6, 6])).toBe('miss');
  });

  it('applies what each result says', () => {
    const seen = new Set<string>();
    for (let seed = 1; seed < 3000; seed++) {
      const stat = STATS[seed % 3];
      const e = delveTheDepths(site, stat, 2, { region: 'terminus', random: seeded(seed) });
      const ids = e.results.map((n) => n.id);
      const danger = ids.some((i) => /danger/.test(i));
      const opportunity = ids.some((i) => i.endsWith('find_an_opportunity'));
      if (e.outcome === 'miss') expect([e.ticks, danger]).toEqual([0, true]);
      else if (e.outcome === 'strong_hit') expect([e.ticks, opportunity, danger]).toEqual([8, true, false]);
      else {
        const text = rowText(e.results[0].id, rowFor(nodes.get(e.results[0].id) as TableNode, e.results[0].row)!, 'en');
        seen.add(text);
        expect(!!e.choice).toBe(/choose one/i.test(text));
        expect(e.ticks).toBe(e.choice ? 0 : /twice/i.test(text) ? 16 : 8);
        expect(danger).toBe(/reveal a danger/i.test(text));
        expect(opportunity).toBe(/take both/i.test(text));
      }
    }
    expect(seen.size).toBeGreaterThanOrEqual(5);
  });

  it('reads the theme and domain cards with the same die', () => {
    for (let seed = 1; seed < 400; seed++) {
      const [d] = rollDanger(site, { region: 'terminus', random: seeded(seed) });
      const walk = (n: RollNode) => {
        if (n.id === 'delve/oracles/moves/reveal_a_danger') expect(n.roll).toBeGreaterThan(45);
        n.children.forEach(walk);
      };
      walk(d);
      const [f] = rollFeature(site, { region: 'terminus', random: seeded(seed) });
      expect(f.id.includes('site_themes')).toBe(f.roll! <= 20);
    }
  });
});

describe('search', () => {
  it('ignores accents and accepts both languages', () => {
    const ids = (q: string) => search(q, 'starforged', false, 'pt').map((h) => h.id);
    expect(ids('acao')).toContain('starforged/oracles/core/action');
    expect(ids('precursor vault')).toContain('recipe:sf-vault');
    expect(ids('faccao')).toContain('recipe:sf-faction');
  });

  it('finds text inside rows and respects the Delve switch', () => {
    expect(search('ferrilheus', 'ironsworn', false, 'pt').length).toBeGreaterThan(0);
    expect(search('monstruosidade', 'ironsworn', false, 'pt').some((h) => h.id.startsWith('delve/'))).toBe(false);
    expect(search('monstruosidade', 'ironsworn', true, 'pt').some((h) => h.id.startsWith('delve/'))).toBe(true);
    expect(search('batedor interestelar', 'starforged', false, 'pt')[0].row).toBe('Batedor Interestelar');
  });
});

describe('physical dice', () => {
  const need = (id: string) => Object.fromEntries(diceNeeded((die) => rollAny(id, { region: 'terminus', die })));

  it('throws one d100 per table the roll always uses', () => {
    expect(need('starforged/oracles/core/action')).toEqual({ 100: 1 });
    expect(need('recipe:is-action-theme')).toEqual({ 100: 2 });
    expect(need('recipe:sf-spark')[100]).toBe(6);
  });

  it('uses the numbers on the table, in order', () => {
    const thrown = [22, 74];
    const root = rollAny('recipe:is-action-theme', { region: 'terminus', die: () => thrown.shift() })!;
    expect(root.children.map((c) => c.roll)).toEqual([22, 74]);
  });

  it('delves with the action die and both challenge dice', () => {
    const site: Site = { theme: 'ancient', domain: 'barrow', rank: 'dangerous', progress: 0 };
    const pool: Record<number, number[]> = { 6: [6], 10: [3, 4] };
    const entry = delveTheDepths(site, 'wits', 2, { region: 'terminus', die: (s) => pool[s]?.shift() });
    expect([entry.action, entry.challenge, entry.outcome]).toEqual([6, [3, 4], 'strong_hit']);
    const thrown = Object.fromEntries(diceNeeded((die) => delveTheDepths(site, 'wits', 2, { region: 'terminus', die })));
    expect([thrown[6], thrown[10]]).toEqual([1, 2]);
  });
});

it('exports a journal with question, results and note', () => {
  const root = rollAny('recipe:is-action-theme', { region: 'terminus' })!;
  const at = Date.UTC(2026, 11, 22, 12);
  const md = toJournal([{ key: 'a', at, game: 'ironsworn', region: 'terminus', root, question: 'Quem?', note: 'Kira.' }], 'Ironsworn', 'pt');
  expect(md).toMatch(/^# Ironsworn\n\n## 22 de dezembro de 2026\n\n### /);
  expect(md).toContain('> Quem?');
  expect(md).toContain('Kira.');
  expect(md).not.toMatch(/id:|undefined/);
});

describe('Brazilian book numbering', () => {
  const at = (id: string, roll: number) => {
    const node = rollTable(id, { region: 'terminus', lang: 'pt', die: () => roll });
    return plain(resultText({ ...node, children: [] }, 'pt'));
  };

  it('gives the row printed next to that number', () => {
    expect(at('starforged/oracles/core/action', 73)).toBe('Perseverar');
    expect(at('starforged/oracles/core/theme', 71)).toBe('Proteção');
    expect(at('classic/oracles/action_and_theme/action', 73)).toBe('Perseverar');
    expect(at('classic/oracles/place/location', 42)).toBe('Costa');
    expect(at('classic/oracles/moves/pay_the_price', 77)).toBe('É estressante.');
    expect(at('starforged/oracles/creatures/basic_form/space', 15)).toBe('Amorfo / elemental');
    expect(at('starforged/oracles/creatures/basic_form/interior', 45)).toBe('Insectoide / exoesqueleto');
    expect(at('starforged/oracles/creatures/basic_form/liquid', 30)).toBe('Peixe / em forma de torpedo');
    expect(at('starforged/oracles/characters/name/given', 27)).toBe('Curtis');
    expect(at('starforged/oracles/location_themes/type', 30)).toBe('Devastado');
  });

  it('restores the original odds where the book misprinted them', () => {
    const look = 'starforged/oracles/settlements/first_look';
    expect([6, 12, 54, 79, 84, 85, 87].map((n) => at(look, n))).toEqual([
      'Arquitetura industrial', 'Arquitetura rústica', 'Defesa intimidadora', 'Localização escondida ou embaixo da superfície',
      'Localização precária', 'Localização temporária ou sazonal', 'Localização temporária ou sazonal',
    ]);
    const vault = 'starforged/oracles/vaults/interior/feature';
    expect([75, 76].map((n) => at(vault, n))).toEqual(['Símbolos ou pictogramas intrincados', 'Sinais de ataque ou batalha']);
    const goal = 'classic/oracles/character/goal';
    expect([47, 48, 89, 90].map((n) => at(goal, n))).toEqual(['Fugir de algo', 'Ganhar conhecimento', 'Tomar o poder', 'Viajar para um lugar']);
  });

  it('covers 1 to 100 once, using every original row', () => {
    for (const t of tables) {
      if (t.delve) continue;
      const rows = numbered(t, 'pt');
      const original = numbered(t, 'en');
      if (original[0].min !== 1 || original.at(-1)!.max !== 100) continue;
      let next = 1;
      for (const r of rows) {
        expect([t.id, r.min]).toEqual([t.id, next]);
        next = r.max + 1;
      }
      expect([t.id, next]).toEqual([t.id, 101]);
      expect(new Set(rows.map((r) => r.row)).size).toBe(original.length);
    }
  });

  it('keeps English numbering, and the range of a result rolled in the other language', () => {
    const table = nodes.get('starforged/oracles/core/action') as TableNode;
    const node = rollTable(table.id, { region: 'terminus', lang: 'en', die: () => 73 });
    expect(resultText(node, 'en')).toBe('Reduce');
    expect(rangeOf(table, 73, node.row, 'pt')?.min).toBe(73);
  });

  it('chains the right table when the order changed', () => {
    const node = runRecipe('sf-location-theme', { region: 'terminus', lang: 'pt', die: () => 30 })!;
    expect(node.children[1].id).toBe('starforged/oracles/location_themes/ruined/feature');
  });
});

describe('isSet', () => {
  it('counts recipes and whole groups, not single tables', () => {
    expect(isSet('recipe:is-spark')).toBe(true);
    expect(isSet('starforged/collections/oracles/characters')).toBe(true);
    expect(isSet('starforged/oracles/characters/first_look')).toBe(false);
    expect(isSet('classic/oracles/moves/ask_the_oracle/likely')).toBe(false);
  });
});
