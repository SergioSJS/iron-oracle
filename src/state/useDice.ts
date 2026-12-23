import { useEffect, useRef, useState } from 'react';
import type DiceBox from '@3d-dice/dice-box';
import { diceNeeded } from '../engine/roll';
import type { Die, GameMode } from '../engine/types';

const COLORS: Record<GameMode, string> = { ironsworn: '#d08a2e', starforged: '#c9431a' };
/** Rede lenta ou placa de vídeo sem WebGL não podem segurar a jogada. */
const PATIENCE_MS = 9000;
const VISIBLE_MS = 1500;

let boxPromise: Promise<DiceBox> | null = null;
/** Duas falhas seguidas: desiste do 3D até recarregar a página. */
let misses = 0;

/** O motor mede o dado pela altura da mesa: em mesa baixa, compensa para não ficar miúdo. */
const diceScale = () => ((document.getElementById('dice')?.clientHeight ?? 600) < 400 ? 9 : 6);

/** O motor 3D é pesado: carrega uma vez só e é reaproveitado. */
function getBox(): Promise<DiceBox> {
  boxPromise ??= import('@3d-dice/dice-box')
    .then(({ default: Box }) => new Box({ container: '#dice', assetPath: `${import.meta.env.BASE_URL}dice/`, scale: diceScale() }).init())
    .catch((error: unknown) => {
      boxPromise = null;
      throw error;
    });
  return boxPromise;
}

const late = () => new Promise<never>((_, reject) => setTimeout(() => reject(new Error('dice timeout')), PATIENCE_MS));

async function throwDice(need: Map<number, number>, themeColor: string, stillWanted: () => boolean): Promise<Die> {
  const box = await getBox();
  if (!stillWanted()) throw new Error('dice too late');
  box.show();
  const dice = await box.roll([...need].map(([sides, n]) => `${n}d${sides}`), { themeColor });
  const pool = new Map<number, number[]>();
  for (const d of dice) {
    const sides = Number(String(d.sides).replace(/^d/i, ''));
    // Zero no par de dados percentuais é 100; no d10, é 10.
    const value = d.value === 0 ? sides : d.value;
    if (value >= 1 && value <= sides) pool.set(sides, [...(pool.get(sides) ?? []), value]);
  }
  return (sides) => pool.get(sides)?.shift();
}

/** `run` precisa ser pura: é simulada antes para saber quantos dados jogar. */
export type Cast = <T>(run: (die?: Die) => T, commit: (result: T) => void) => void;

export function useDice(enabled: boolean, game: GameMode) {
  const [rolling, setRolling] = useState(false);
  const busy = useRef(false);
  const turn = useRef(0);

  // Aquece o motor com a página parada, para a primeira jogada não esperar o download.
  useEffect(() => {
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!enabled || saving) return;
    const id = setTimeout(() => getBox().catch(() => undefined), 1500);
    return () => clearTimeout(id);
  }, [enabled]);

  const cast: Cast = (run, commit) => {
    // Clique durante uma jogada não espera na fila: sai na hora, sem dado 3D.
    if (!enabled || misses >= 2 || busy.current) return commit(run());
    const need = diceNeeded(run);
    if (need.size === 0) return commit(run());
    busy.current = true;
    setRolling(true);
    const mine = ++turn.current;
    // Passou do prazo: o app já sorteou, então o dado não pode mais aparecer com outro número.
    let waiting = true;
    Promise.race([throwDice(need, COLORS[game], () => waiting), late()])
      .then(
        (die) => ((misses = 0), die),
        () => void misses++,
      )
      .then((die) => {
        waiting = false;
        busy.current = false;
        setRolling(false);
        commit(run(die));
        setTimeout(() => mine === turn.current && !busy.current && boxPromise?.then((b) => b.hide(), () => undefined), die ? VISIBLE_MS : 0);
      });
  };
  return { cast, rolling };
}
