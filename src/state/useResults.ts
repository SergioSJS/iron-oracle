import { useState } from 'react';
import { appendAt, nodeAt, rollAny, updateAt } from '../engine/roll';
import type { Path } from '../engine/roll';
import type { GameMode, Language, LogEntry, Region } from '../engine/types';
import { parseLog } from './parse';
import { usePersisted } from './persisted';
import type { Cast } from './useDice';

const LIMIT = 200;
export const newKey = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;

export function useResults(game: GameMode, region: Region, lang: Language, cast: Cast) {
  const [log, setLog] = usePersisted<LogEntry[]>('oracleLog', parseLog, []);
  const [undo, setUndo] = useState<LogEntry[] | null>(null);
  const entries = log.filter((e) => e.game === game);

  const edit = (key: string, fn: (e: LogEntry) => LogEntry) => setLog((prev) => prev.map((e) => (e.key === key ? fn(e) : e)));

  const roll = (id: string, onDone: () => void, question?: string) =>
    cast(
      (die) => rollAny(id, { region, lang, die }),
      (root) => {
        if (!root) return;
        setUndo(null);
        setLog((prev) => [{ key: newKey(), at: Date.now(), game, region, root, ...(question && { question }) }, ...prev].slice(0, LIMIT));
        onDone();
      },
    );

  /** Rola um link dentro do resultado que o citou, na região daquele resultado. */
  const follow = (entry: LogEntry, path: Path, target: string, from?: string) =>
    cast(
      (die) => rollAny(target, { region: entry.region, lang, die }, from),
      (child) => child && edit(entry.key, (e) => ({ ...e, root: appendAt(e.root, path, child) })),
    );

  const reroll = (entry: LogEntry, path: Path) => {
    const old = nodeAt(entry.root, path);
    if (!old) return;
    cast(
      (die) => rollAny(old.id, { region: entry.region, lang, die }),
      (next) => next && edit(entry.key, (e) => ({ ...e, root: updateAt(e.root, path, () => next) ?? e.root })),
    );
  };

  const annotate = (key: string, note: string) => edit(key, (e) => ({ ...e, note: note.trim() || undefined }));

  const remove = (entry: LogEntry, path: Path) => {
    setLog((prev) => prev.flatMap((e) => {
      if (e.key !== entry.key) return [e];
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

  return { entries, roll, follow, reroll, annotate, remove, clear, restore, canUndo: undo !== null, dismissUndo: () => setUndo(null) };
}

export type Results = ReturnType<typeof useResults>;
