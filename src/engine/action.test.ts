import { describe, expect, it } from 'vitest';
import { parseLog } from '../state/parse';
import { burnOutcome, resultOf, rollAction, scoreOf } from './action';
import type { ActionRequest } from './action';
import { diceNeeded, readDice } from './roll';
import { entryText, toJournal } from './text';
import type { MoveEntry } from './types';

const ask = (over: Partial<ActionRequest> = {}): ActionRequest => ({ kind: 'action', stat: 'iron', value: 2, adds: 0, momentum: 2, ...over });
const roll = (dice: Record<number, number[]>, over?: Partial<ActionRequest>) => {
  const pool = structuredClone(dice);
  return rollAction(ask(over), (s) => pool[s]?.shift());
};

describe('action roll', () => {
  it('beats a challenge die only when strictly greater', () => {
    expect(resultOf(roll({ 6: [3], 10: [4, 4] }))).toBe('strong_hit');
    expect(resultOf(roll({ 6: [3], 10: [4, 5] }))).toBe('weak_hit');
    expect(resultOf(roll({ 6: [3], 10: [5, 6] }))).toBe('miss');
  });

  it('caps the score at 10, so a 10 on a challenge die is never beaten', () => {
    const r = roll({ 6: [6], 10: [10, 9] }, { value: 4, adds: 3 });
    expect([scoreOf(r), resultOf(r)]).toEqual([10, 'weak_hit']);
  });

  it('cancels the action die that matches negative momentum', () => {
    expect(scoreOf(roll({ 6: [3], 10: [1, 1] }, { momentum: -3 }))).toBe(2);
    expect(scoreOf(roll({ 6: [4], 10: [1, 1] }, { momentum: -3 }))).toBe(6);
    expect(scoreOf(roll({ 6: [3], 10: [1, 1] }, { momentum: 3 }))).toBe(5);
  });

  it('rolls progress without an action die, and never burns momentum on it', () => {
    const r = roll({ 10: [7, 9] }, { kind: 'progress', value: 8, stat: undefined });
    expect([r.action, scoreOf(r), resultOf(r)]).toEqual([undefined, 8, 'weak_hit']);
    expect(burnOutcome(r, 10)).toBeNull();
    expect([...diceNeeded((die) => rollAction(r, die))]).toEqual([[10, 2]]);
  });

  it('offers to burn momentum only when it helps, once', () => {
    const r = roll({ 6: [1], 10: [5, 8] });
    expect(burnOutcome(r, 5)).toBeNull();
    expect(burnOutcome(r, 6)).toBe('weak_hit');
    expect(burnOutcome(r, 9)).toBe('strong_hit');
    expect(burnOutcome(r, -2)).toBeNull();
    const burned = { ...r, burned: 9 };
    expect([resultOf(burned), burnOutcome(burned, 10)]).toEqual(['strong_hit', null]);
  });
});

describe('moves in the journal', () => {
  const entry = (over?: Partial<ActionRequest>): MoveEntry => ({
    key: 'a', at: Date.UTC(2026, 11, 23, 12), game: 'ironsworn', note: 'Kira.',
    roll: roll({ 6: [3], 10: [4, 9] }, { adds: 1, move: { id: 'strike', title: { pt: 'Golpear', en: 'Strike' } }, ...over }),
  });

  it('exports in the current language', () => {
    expect(entryText(entry(), 'pt')).toBe('Golpear (+Ferro): Sucesso parcial\n3 + 2 + 1 = 6 contra 4 e 9\nKira.');
    expect(entryText(entry(), 'en')).toContain('Strike (+Iron): Weak hit');
    expect(toJournal([entry()], 'Ironsworn', 'pt')).toMatch(/### \S+ Golpear\n\n- Golpear \(\+Ferro\): Sucesso parcial/);
    expect(entryText(entry({ move: undefined, stat: undefined, value: 0, adds: -1 }), 'pt')).toContain('Rolagem de ação: Falha\n3 − 1 = 2 contra 4 e 9');
  });

  it('survives storage, and drops what is broken', () => {
    const good = entry();
    const stored = JSON.parse(JSON.stringify([good, { ...good, roll: { ...good.roll, challenge: [1] } }, { ...good, roll: { ...good.roll, value: 'x' } }, { ...good, roll: null }, { ...good, roll: { ...good.roll, move: { id: 'x' } } }]));
    expect(parseLog(stored)).toEqual([JSON.parse(JSON.stringify(good))]);
  });
});

describe('readDice', () => {
  it('hands out the values read, by size', () => {
    const die = readDice([{ sides: 'd6', value: 4 }, { sides: 10, value: 10 }, { sides: 'd10', value: 3 }]);
    expect([die(10), die(6), die(10), die(10)]).toEqual([10, 4, 3, undefined]);
  });
  it('reads a double zero as 100', () => expect(readDice([{ sides: 100, value: 0 }])(100)).toBe(100));
  it('refuses an unread die instead of calling it a maximum', () => {
    expect(() => readDice([{ sides: 6, value: 0 }, { sides: 10, value: 10 }, { sides: 10, value: 10 }])).toThrow();
  });
  it('leaves a die without value to the generator', () => expect(readDice([{ sides: 100, value: NaN }])(100)).toBeUndefined());
});
