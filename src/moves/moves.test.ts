import { describe, expect, it } from 'vitest';
import { categoriesOf, moveOf, movesOf, plainText } from './content';
import { splitRollOption } from './rollOption';
import { searchMoves } from './searchMoves';
import { fillFor } from './tint';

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
