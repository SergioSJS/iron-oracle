import { nodes } from '../engine/data';
import { numbered, rangeOf } from '../engine/numbering';
import type { RollNode } from '../engine/types';
import { useI18n } from '../i18n/context';

/** Régua do dado: onde o número caiu e o tamanho da faixa que ele acertou. */
export function FateRail({ node }: { node: RollNode }) {
  const { lang, t } = useI18n();
  const table = nodes.get(node.id);
  if (table?.kind !== 'table' || node.roll === undefined) return null;
  const row = rangeOf(table, node.roll, node.row, lang);
  if (!row) return null;
  const rows = numbered(table, lang);
  const low = Math.min(...rows.map((r) => r.min));
  const span = Math.max(...rows.map((r) => r.max)) - low + 1;
  const { min, max } = row;
  const pct = (n: number) => `${(n / span) * 100}%`;
  return (
    <div className="rail" role="img" aria-label={t('results.range', { roll: node.roll, min, max })}>
      <span className="rail-range" style={{ left: pct(min - low), width: pct(max - min + 1) }} />
      <span className="rail-pin" style={{ left: pct(node.roll - low + 0.5) }} />
    </div>
  );
}
