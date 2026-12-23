import { useEffect, useRef, useState } from 'react';
import type DiceBox from '@3d-dice/dice-box';
import { diceNeeded, isSet, readDice } from '../engine/roll';
import { playDice } from './sound';
import type { Die } from '../engine/types';

/**
 * O padrão do motor leva de 3 a 5 s: o dado flutua e ele espera cada tremor invisível parar.
 * Mais peso e atrito assentam logo; o limite congela o dado quando só falta o tremor.
 */
const PHYSICS = { gravity: 5, linearDamping: 0.9, angularDamping: 0.98, friction: 1, restitution: 0, throwForce: 10, spinForce: 8, startingHeight: 6, settleTimeout: 1400 };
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
    .then(({ default: Box }) => new Box({ container: '#dice', assetPath: `${import.meta.env.BASE_URL}dice/`, scale: diceScale(), ...PHYSICS }).init())
    .catch((error: unknown) => {
      boxPromise = null;
      throw error;
    });
  return boxPromise;
}

/**
 * Some só da vista. O `hide()` do motor usa `display: none`: se a janela mudar de tamanho nesse meio-tempo,
 * ele mede 0 × 0, a física vira NaN e nenhum dado é lido até recarregar a página.
 */
const showDice = (on: boolean) => document.getElementById('dice')?.classList.toggle('dice-off', !on);

const late = () => new Promise<never>((_, reject) => setTimeout(() => reject(new Error('dice timeout')), PATIENCE_MS));

async function throwDice(need: Map<number, number>, themeColor: string, stillWanted: () => boolean, onThrow: () => void): Promise<Die> {
  const box = await getBox();
  if (!stillWanted()) throw new Error('dice too late');
  showDice(true);
  onThrow();
  let dice = await box.roll([...need].map(([sides, n]) => `${n}d${sides}`), { themeColor });
  // No d100, o motor às vezes responde antes de somar o segundo dado do par; a soma chega logo depois.
  for (let i = 0; i < 12 && dice.some((d) => !Number.isFinite(d.value)); i++) {
    await new Promise((done) => setTimeout(done, 50));
    dice = box.getRollResults().flatMap((g) => g.rolls);
  }
  try {
    return readDice(dice);
  } catch (error) {
    // Motor que não lê os próprios dados não se recupera: a próxima jogada monta outro.
    boxPromise = null;
    document.getElementById('dice')?.replaceChildren();
    throw error;
  }
}

/** `run` precisa ser pura: é simulada antes para saber quantos dados jogar. `id` diz se é um conjunto. */
export type Cast = <T>(run: (die?: Die) => T, commit: (result: T) => void, id?: string) => void;

export function useDice(enabled: boolean, onSets: boolean, color: string, sound: boolean) {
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

  const cast: Cast = (run, commit, id) => {
    // Clique durante uma jogada não espera na fila: sai na hora, sem dado 3D.
    const flat = !enabled || misses >= 2 || busy.current || (!onSets && !!id && isSet(id));
    if (flat && !sound) return commit(run());
    const need = diceNeeded(run);
    const count = [...need.values()].reduce((a, b) => a + b, 0);
    if (flat || !count) {
      if (sound && count) playDice(count, false);
      return commit(run());
    }
    busy.current = true;
    setRolling(true);
    const mine = ++turn.current;
    // Passou do prazo: o app já sorteou, então o dado não pode mais aparecer com outro número.
    let waiting = true;
    Promise.race([throwDice(need, color, () => waiting, () => sound && playDice(count, true)), late()])
      .then(
        (die) => ((misses = 0), die),
        () => void misses++,
      )
      .then((die) => {
        waiting = false;
        busy.current = false;
        setRolling(false);
        commit(run(die));
        setTimeout(() => mine === turn.current && !busy.current && showDice(false), die ? VISIBLE_MS : 0);
      });
  };
  return { cast, rolling };
}
