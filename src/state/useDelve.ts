import { useState } from 'react';
import { MAX_TICKS, TICKS, delveTheDepths, locateObjective, rollDanger, rollFeature, rollOpportunity } from '../engine/delve';
import type { DelveEntry, DelveStat, Site } from '../engine/delve';
import { appendAt, rollAny } from '../engine/roll';
import type { Language } from '../engine/types';
import type { Path } from '../engine/roll';
import { parseDelveLog, parseSite } from './parse';
import { usePersisted } from './persisted';
import type { Cast } from './useDice';
import { newKey } from './useResults';


export function useDelve(lang: Language, cast: Cast) {
  // Tabelas de Ironsworn não variam por região.
  const CTX = { region: 'terminus' as const, lang };
  const [site, setSite] = usePersisted<Site | null>('delveState', parseSite, null);
  const [log, setLog] = usePersisted<DelveEntry[]>('delveLog', parseDelveLog, []);
  const [undo, setUndo] = useState<{ site: Site | null; log: DelveEntry[] } | null>(null);

  const advance = (ticks: number) => setSite((s) => s && { ...s, progress: Math.min(MAX_TICKS, Math.max(0, s.progress + ticks)) });

  const add = (draft: Omit<DelveEntry, 'key' | 'at'>) => {
    setLog((prev) => [{ ...draft, key: newKey(), at: Date.now() }, ...prev].slice(0, 100));
    if (draft.ticks) advance(draft.ticks);
  };

  const edit = (key: string, fn: (e: DelveEntry) => DelveEntry) => setLog((prev) => prev.map((e) => (e.key === key ? fn(e) : e)));

  return {
    site,
    log,
    advance,
    canUndo: undo !== null,
    begin: (next: Site) => {
      setUndo(null);
      setSite(next);
      if (!site) setLog([]);
    },
    leave: () => {
      setUndo({ site, log });
      setSite(null);
    },
    restore: () => {
      if (undo) {
        setSite(undo.site);
        setLog(undo.log);
      }
      setUndo(null);
    },
    delve: (stat: DelveStat, bonus: number) => site && cast((die) => delveTheDepths(site, stat, bonus, { ...CTX, die }), add),
    objective: () => site && cast((die) => locateObjective(site, { ...CTX, die }), add),
    feature: () => site && cast((die) => rollFeature(site, { ...CTX, die }), (results) => add({ kind: 'feature', ticks: 0, results })),
    danger: () => site && cast((die) => rollDanger(site, { ...CTX, die }), (results) => add({ kind: 'danger', ticks: 0, results })),
    opportunity: () => cast((die) => rollOpportunity({ ...CTX, die }), (results) => add({ kind: 'opportunity', ticks: 0, results })),
    /** Sucesso parcial com escolha: progresso (e a nova área) ou oportunidade. */
    choose: (entry: DelveEntry, option: 'progress' | 'opportunity') => {
      if (!site) return;
      const ticks = option === 'progress' ? TICKS[site.rank] : 0;
      // Fecha a escolha já no clique: um segundo clique não pode marcar progresso de novo.
      edit(entry.key, (e) => ({ ...e, choice: false, ticks }));
      if (ticks) advance(ticks);
      cast(
        (die) => (option === 'progress' ? rollFeature(site, { ...CTX, die }) : rollOpportunity({ ...CTX, die })),
        (extra) => edit(entry.key, (e) => ({ ...e, results: [...e.results, ...extra] })),
      );
    },
    follow: (entry: DelveEntry, index: number, path: Path, target: string, from?: string) => {
      cast(
        (die) => rollAny(target, { ...CTX, die }, from),
        (child) => child && edit(entry.key, (e) => ({ ...e, results: e.results.map((n, i) => (i === index ? appendAt(n, path, child) : n)) })),
      );
    },
  };
}

export type Delve = ReturnType<typeof useDelve>;
