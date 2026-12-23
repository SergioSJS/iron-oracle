import { useEffect, useRef, useState } from 'react';
import type { ActionOutcome } from '../engine/action';
import type { StringKey } from '../i18n/strings';
import { loadDiceSounds, playSound, wakeSound } from './sound';
import { newKey } from './useResults';

export interface Impact {
  key: string;
  outcome: ActionOutcome;
  word: StringKey;
  /** Dados iguais: o número que saiu nos dois. */
  match?: number;
}
export type Strike = (outcome: ActionOutcome, pair: [number, number], word?: StringKey) => void;

/** Tempo na tela: precisa cobrir a animação mais longa de cada caso em impact.css. */
const LASTS_MS = 2000;
const MATCH_LASTS_MS = 2700;

export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Efeito de tela e som de cada jogada de movimento e de cada sim ou não. Só um por vez: a jogada nova toma o lugar. */
export function useImpact(enabled: boolean, sound: boolean) {
  const [impact, setImpact] = useState<Impact | null>(null);
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  useEffect(() => {
    if (!sound) return;
    void loadDiceSounds();
    window.addEventListener('pointerdown', wakeSound);
    return () => window.removeEventListener('pointerdown', wakeSound);
  }, [sound]);

  const strike: Strike = (outcome, [a, b], word = `delve.${outcome}`) => {
    if (sound) playSound(outcome, a === b);
    if (!enabled || prefersStill()) return;
    const match = a === b ? a : undefined;
    clearTimeout(timer.current);
    setImpact({ key: newKey(), outcome, word, match });
    timer.current = window.setTimeout(() => setImpact(null), match !== undefined ? MATCH_LASTS_MS : LASTS_MS);
  };
  return { impact, strike };
}
