import type { GameMode } from '../engine/types';
import { readStored } from './persisted';

/** 'game' acompanha o jogo aberto; senão, uma cor em hexadecimal, a única forma que o motor 3D entende. */
export type DiceColor = 'game' | `#${string}`;

const GAME_COLORS: Record<GameMode, string> = { ironsworn: '#d08a2e', starforged: '#c9431a' };
export const colorFor = (setting: DiceColor, game: GameMode) => (setting === 'game' ? GAME_COLORS[game] : setting);
export const GAME_SWATCH = `linear-gradient(135deg, ${GAME_COLORS.ironsworn} 50%, ${GAME_COLORS.starforged} 50%)`;

export const parseDiceColor = (v: unknown): DiceColor | null => (v === 'game' || (typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v)) ? (v.toLowerCase() as DiceColor) : null);
/** Quem já escolheu cor no Pocket Moves, no mesmo navegador, continua com ela. */
export const firstDiceColor = () => readStored<DiceColor>('pocket-moves:dice-color', parseDiceColor, 'game');

/** Saturação e luz fixas: em qualquer matiz, o número do dado continua legível. */
export function hueToHex(hue: number): `#${string}` {
  const channel = (n: number) => {
    const k = (n + hue / 30) % 12;
    return Math.round(255 * (0.45 - 0.45 * 0.45 * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${channel(0)}${channel(8)}${channel(4)}`;
}

export function hexToHue(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const max = Math.max(r, g, b);
  const span = max - Math.min(r, g, b);
  if (!span) return 0;
  const sixth = max === r ? ((g - b) / span + 6) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return Math.round(sixth * 60);
}
