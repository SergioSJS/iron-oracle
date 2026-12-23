import type { CSSProperties } from 'react';
import type { GameMode } from '../engine/types';

const channel = (v: number) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
const contrastWithWhite = (rgb: number[]) => {
  const [r, g, b] = rgb.map((v) => channel(v / 255));
  return 1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05);
};

/** Cor do tema, escurecida só o bastante para letra branca ser legível. */
export function fillFor(hex: string): string {
  let rgb = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  while (contrastWithWhite(rgb) < 4.6) rgb = rgb.map((v) => v * 0.97);
  return `rgb(${rgb.map(Math.round).join(' ')})`;
}

export const HOME_COLOR = '#4a5058';
export const FAVORITES_COLOR = '#8a5a00';

export const tint = (c?: { color: string }) => (c ? ({ '--tint': fillFor(c.color) }) as CSSProperties : undefined);

/** Oráculos não têm cor no livro: uma só por jogo. No Ironsworn, a mesma dos movimentos. */
export const ORACLE_COLOR: Record<GameMode, string> = { ironsworn: '#30393d', starforged: '#2b3650' };
