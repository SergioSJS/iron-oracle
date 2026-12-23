import { useState } from 'react';
import { outcomeOf, resultOf, rollAction } from '../engine/action';
import type { ActionRequest } from '../engine/action';
import { answerOf } from '../engine/answer';
import { appendAt, nodeAt, rollAny, updateAt } from '../engine/roll';
import type { Path } from '../engine/roll';
import type { GameMode, Language, LogEntry, MoveEntry, OracleEntry, Region, RollNode } from '../engine/types';
import { parseLog } from './parse';
import { usePersisted } from './persisted';
import type { Cast } from './useDice';
import type { Strike } from './useImpact';

const LIMIT = 200;
export const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function useResults(game: GameMode, region: Region, lang: Language, cast: Cast, strike: Strike) {
  const [log, setLog] = usePersisted<LogEntry[]>('oracleLog', parseLog, []);
  const [undo, setUndo] = useState<LogEntry[] | null>(null);
  const entries = log.filter((e) => e.game === game);

  const edit = (key: string, fn: (e: LogEntry) => LogEntry) => setLog((prev) => prev.map((e) => (e.key === key ? fn(e) : e)));

  const add = (entry: LogEntry) => {
    setUndo(null);
    setLog((prev) => [entry, ...prev].slice(0, LIMIT));
  };
  const editRoot = (key: string, fn: (root: RollNode) => RollNode) => edit(key, (e) => ('roll' in e ? e : { ...e, root: fn(e.root) }));

  /** Sim acende, não apaga; duplicata vale como crítico. */
  const tell = (node: RollNode) => {
    const answer = answerOf(node);
    if (answer) strike(answer.yes ? 'strong_hit' : 'miss', answer.digits, answer.yes ? 'impact.yes' : 'impact.no');
  };

  const rollMove = (request: ActionRequest, onDone: () => void) =>
    cast(
      (die) => rollAction(request, die),
      (rolled) => {
        add({ key: newKey(), at: Date.now(), game, roll: rolled });
        strike(resultOf(rolled), rolled.challenge);
        onDone();
      },
    );

  /** Mesmos atributo e adicionais, com o ímpeto de agora, no lugar da jogada anterior. */
  const rerollMove = (entry: MoveEntry, momentum: number) =>
    cast(
      (die) => rollAction({ ...entry.roll, momentum }, die),
      (rolled) => {
        edit(entry.key, (e) => ({ ...e, roll: rolled }));
        strike(resultOf(rolled), rolled.challenge);
      },
    );

  const burn = (entry: MoveEntry, momentum: number) => {
    edit(entry.key, (e) => ('roll' in e ? { ...e, roll: { ...e.roll, burned: momentum } } : e));
    strike(outcomeOf(momentum, entry.roll.challenge), entry.roll.challenge);
  };

  const roll = (id: string, onDone: () => void, question?: string) =>
    cast(
      (die) => rollAny(id, { region, lang, die }),
      (root) => {
        if (!root) return;
        add({ key: newKey(), at: Date.now(), game, region, root, ...(question && { question }) });
        tell(root);
        onDone();
      },
      id,
    );

  /** Rola um link dentro do resultado que o citou, na região daquele resultado. */
  const follow = (entry: OracleEntry, path: Path, target: string, from?: string) =>
    cast(
      (die) => rollAny(target, { region: entry.region, lang, die }, from),
      (child) => child && editRoot(entry.key, (root) => appendAt(root, path, child)),
      target,
    );

  const reroll = (entry: OracleEntry, path: Path) => {
    const old = nodeAt(entry.root, path);
    if (!old) return;
    cast(
      (die) => rollAny(old.id, { region: entry.region, lang, die }),
      (next) => {
        if (!next) return;
        editRoot(entry.key, (root) => updateAt(root, path, () => next) ?? root);
        tell(next);
      },
      old.id,
    );
  };

  const annotate = (key: string, note: string) => edit(key, (e) => ({ ...e, note: note.trim() || undefined }));

  const remove = (entry: LogEntry, path: Path = []) => {
    setLog((prev) => prev.flatMap((e) => {
      if (e.key !== entry.key) return [e];
      if ('roll' in e) return [];
      const root = updateAt(e.root, path, () => null);
      return root ? [{ ...e, root }] : [];
    }));
  };

  const clear = () => {
    setUndo(log);
    setLog((prev) => prev.filter((e) => e.game !== game));
  };

  const restore = () => {
    if (undo) setLog(undo);
    setUndo(null);
  };

  return { entries, roll, rollMove, rerollMove, burn, follow, reroll, annotate, remove, clear, restore, canUndo: undo !== null, dismissUndo: () => setUndo(null) };
}

export type Results = ReturnType<typeof useResults>;
