import { describe, expect, it } from 'vitest';
import { categoriesOf, moveOf, movesOf, plainText } from './content';
import { splitRollOption } from './rollOption';
import { getTable, nodes } from '../engine/data';
import { numbered } from '../engine/numbering';
import { blockFor, rowOf, setupOf, statsIn, tableRolls } from './rolls';
import { searchMoves } from './searchMoves';
import { fillFor } from '../components/tint';

const games = ['ironsworn', 'starforged'] as const;
const langs = ['pt', 'en'] as const;

describe('moves content', () => {
  it('has the same moves in both languages, each in a known category', () => {
    for (const game of games) {
      expect(movesOf(game, 'pt').map((m) => m.id)).toEqual(movesOf(game, 'en').map((m) => m.id));
      for (const lang of langs) {
        const ids = new Set(categoriesOf(game, true, lang).map((c) => c.id));
        expect(movesOf(game, lang).filter((m) => !ids.has(m.categoryId))).toEqual([]);
      }
    }
  });

  it('resolves every cross reference', () => {
    for (const game of games) for (const lang of langs) {
      const cited = [...JSON.stringify(movesOf(game, lang)).matchAll(/\{move:([^}]+)\}/g)].map((m) => m[1]);
      expect(cited.length).toBeGreaterThan(50);
      expect(cited.filter((id) => !moveOf(game, id, lang))).toEqual([]);
    }
  });

  it('never carries the licence line of the source PDF', () => {
    for (const game of games) for (const lang of langs) expect(JSON.stringify(movesOf(game, lang))).not.toMatch(/licenciado para/i);
  });

  it('leaves no markup in plain text', () => {
    expect(plainText(moveOf('starforged', 'face-danger', 'pt')!.outcomes.miss!, 'starforged', 'pt')).toContain('Você deve Pagar o Preço.');
  });
});

describe('moves search', () => {
  const ids = (q: string, delve = true) => searchMoves(q, 'ironsworn', delve, 'pt').map((m) => m.id);

  it('puts title matches first, in either language and without accents', () => {
    expect(ids('preco')[0]).toBe('pay-the-price');
    expect(ids('pay the price')[0]).toBe('pay-the-price');
  });

  it('hides Delve moves when Delve is off', () => {
    expect(ids('profundezas')).toContain('delve-the-depths');
    expect(ids('profundezas', false)).not.toContain('delve-the-depths');
  });
});

describe('roll options', () => {
  it('splits the approach from the stat, and leaves other shapes whole', () => {
    expect(splitRollOption('Com rapidez, agilidade ou precisão: **role +acuidade**.')).toEqual({ approach: 'Com rapidez, agilidade ou precisão', stat: '+acuidade' });
    expect(splitRollOption('With speed: **Roll +edge**')).toEqual({ approach: 'With speed', stat: '+edge' });
    expect(splitRollOption('Qualquer coisa').stat).toBeUndefined();
  });
});

describe('category colours', () => {
  it('always carry a readable white label', () => {
    for (const game of games) for (const c of categoriesOf(game, true, 'pt')) expect(fillFor(c.color)).toMatch(/^rgb\(\d+ \d+ \d+\)$/);
    expect(fillFor('#883529')).toBe('rgb(136 53 41)');
    expect(fillFor('#818992')).not.toBe('rgb(129 137 146)');
  });
});

describe('what each move rolls', () => {
  it('knows the stats of every move that has a hit or a miss', () => {
    for (const game of games) for (const m of movesOf(game, 'en')) {
      const setup = setupOf(game, m.id);
      expect(!!setup, m.id).toBe(Object.keys(m.outcomes).length > 0);
      if (setup?.kind === 'action') {
        expect(setup.stats.length, m.id).toBeGreaterThan(0);
        expect(setup.options.every((o) => o.length > 0), m.id).toBe(true);
        expect(setup.options.length).toBe(moveOf(game, m.id, 'pt')!.rollOptions?.length ?? 0);
      } else if (setup) expect(m.trigger, m.id).toMatch(/challenge dice/);
      for (const o of ['strong_hit', 'weak_hit', 'miss'] as const) if (setup) expect(blockFor(o, m.outcomes), m.id).toBeDefined();
    }
  });

  it('reads stats, conditions and the companion', () => {
    expect(setupOf('ironsworn', 'strike')).toMatchObject({ stats: ['iron', 'edge'], highest: false });
    expect(setupOf('ironsworn', 'endure-harm')).toMatchObject({ stats: ['health', 'iron'], highest: true });
    expect(setupOf('ironsworn', 'companion-endure-harm')).toMatchObject({ stats: ['heart', 'companion'] });
    expect(setupOf('starforged', 'repair')).toMatchObject({ options: [['wits'], ['supply']] });
    expect(setupOf('starforged', 'fulfill-your-vow')).toEqual({ kind: 'progress' });
    expect(statsIn('suffer -health, add +1')).toEqual([]);
  });

  it('rolls every printed d100 table on the oracle with the same rows', () => {
    for (const game of games) for (const m of movesOf(game, 'en')) {
      const printed = m.tables?.[0]?.rows.at(-1)?.[0].endsWith('100') ?? false;
      const rolls = tableRolls(game, m.id);
      expect(rolls.length > 0, m.id).toBe(printed);
      for (const { oracle, column } of rolls) {
        expect(nodes.has(oracle), oracle).toBe(true);
        for (const lang of langs) {
          const book = moveOf(game, m.id, lang)!.tables![0].rows;
          const rows = numbered(getTable(oracle), lang);
          for (const { min, max } of rows) {
            const at = rowOf(book, column, min);
            expect(book[at]?.[column].split('–').map(Number), `${oracle} ${lang}`).toEqual(min === max ? [min] : [min, max]);
          }
        }
      }
    }
  });
});
