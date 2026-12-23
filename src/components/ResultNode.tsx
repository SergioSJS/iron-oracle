import { useState } from 'react';
import { FaPlus, FaRedo, FaTimes } from 'react-icons/fa';
import { answerOf } from '../engine/answer';
import { nodes, references, resolveId } from '../engine/data';
import { linksIn, rowFor } from '../engine/roll';
import type { Path } from '../engine/roll';
import { fullNameOf, labelOf, nameOf, resultText, rowDetail, spokenChildren } from '../engine/text';
import type { RollNode } from '../engine/types';
import { useI18n } from '../i18n/context';
import { FateRail } from './FateRail';
import { RichText } from './RichText';
import { ChallengeDie, PercentDice } from './RolledDie';

export interface NodeActions {
  onFollow: (path: Path, target: string, from?: string) => void;
  onReference: (id: string) => void;
  onReroll?: (path: Path) => void;
  onRemove?: (path: Path) => void;
}

interface Props extends NodeActions {
  node: RollNode;
  path?: Path;
  /** Destaque: texto grande e régua do dado. */
  lead?: boolean;
  /** Id do pai, para não repetir o contexto no nome. */
  within?: string;
  /** Tabelas já roladas ao lado: não sugerir de novo. */
  siblings?: string[];
  /** Mostra links como texto, quando o app já fez o que a linha manda. */
  inert?: boolean;
}

/** Tabelas que a linha sugere e que ainda não foram roladas aqui. */
function useSuggestions(node: RollNode, siblings: string[]): string[] {
  const table = nodes.get(node.id);
  if (table?.kind !== 'table') return [];
  const row = rowFor(table, node.row);
  if (!row) return [];
  const inText = new Set(linksIn(row.text).map((l) => resolveId(l.target, node.id)));
  const ids = [...(row.suggestions?.oracles ?? []), ...(row.oracle_rolls ?? []).map((o) => o.oracle)];
  const found = ids.map((id) => id && resolveId(id, node.id)).filter((id): id is string => !!id && id !== node.id);
  return [...new Set(found)].filter((id) => !inText.has(id) && !siblings.includes(id) && !node.children.some((c) => c.id === id));
}

export function ResultNode({ node, path = [], lead = false, within, siblings = [], inert = false, ...actions }: Props) {
  const { lang, t } = useI18n();
  const suggestions = useSuggestions(node, siblings);
  const [open, setOpen] = useState(false);
  const spoken = spokenChildren(node, lang);
  const shown = node.children.map((child, index) => ({ child, index })).filter((x) => open || !spoken.has(x.child));
  const { onFollow, onReference, onReroll, onRemove } = actions;
  const table = nodes.get(node.id);
  const row = table?.kind === 'table' ? rowFor(table, node.row) : undefined;
  // Tabela curta, de até dez faixas: um d10 basta.
  const small = table?.kind === 'table' && table.rows.every((r) => (r.max ?? r.min ?? 0) <= 10);
  const text = resultText(node, lang);
  const detail = row ? rowDetail(node.id, row, lang) : '';
  const name = labelOf(node.id, lang, within);
  const more = table?.kind === 'table' && (table.recommended?.max ?? 1) > 1 && onReroll;

  // Só nas tabelas de sim e não a duplicata (11, 22… 00) muda a leitura.
  const answer = answerOf(node);
  const isMatch = !!answer && answer.digits[0] === answer.digits[1];
  const twist = `recipe:${node.id.startsWith('classic') ? 'is' : 'sf'}-action-theme`;

  const renderLink = (label: string, target: string, key: number) => {
    const id = resolveId(target, node.id);
    if (!id || inert) return null;
    const isText = references.has(id);
    return (
      <button key={key} type="button" className={isText ? 'link link-read' : 'link'} onClick={() => (isText ? onReference(id) : onFollow(path, target, node.id))}>
        {label}
      </button>
    );
  };

  return (
    <div className={`node${lead ? ' node-lead' : ''}${node.roll === undefined ? ' node-group' : ''}`}>
      <div className="node-row">
        {lead && node.roll !== undefined && (small ? <ChallengeDie value={node.roll} beaten tilt={-8} /> : <PercentDice value={node.roll} />)}
        <div className="node-main">
          <p className="node-name">
            {name}
            {node.roll !== undefined && <span className="node-roll">{node.roll}</span>}
          </p>
          {text && (
            <p className="node-text" lang={lang === 'pt' ? 'pt-BR' : 'en'}>
              <RichText text={text} renderLink={renderLink} />
            </p>
          )}
          {detail && <p className="node-detail"><RichText text={detail} renderLink={renderLink} /></p>}
        </div>
        <div className="node-actions">
          {more && (
            <button type="button" className="icon-button" aria-label={t('results.more', { name })} title={t('results.more', { name })} onClick={() => onFollow(path, node.id)}>
              <FaPlus aria-hidden />
            </button>
          )}
          {onReroll && (
            <button type="button" className="icon-button" aria-label={t('results.rerollNamed', { name })} title={t('results.reroll')} onClick={() => onReroll(path)}>
              <FaRedo aria-hidden />
            </button>
          )}
          {onRemove && (
            <button type="button" className="icon-button" aria-label={`${t('results.remove')}: ${name}`} title={t('results.remove')} onClick={() => onRemove(path)}>
              <FaTimes aria-hidden />
            </button>
          )}
        </div>
      </div>
      {lead && <FateRail node={node} />}
      {isMatch && (
        <div className="match">
          <p>{t('ask.match')}</p>
          {!node.children.length && !inert && (
            <button type="button" className="chip" onClick={() => onFollow(path, twist)}>{nameOf(twist, lang)}</button>
          )}
        </div>
      )}
      {suggestions.length > 0 && (
        <div className="chips">
          {suggestions.map((id) => (
            <button key={id} type="button" className="chip" onClick={() => onFollow(path, id, node.id)}>
              {fullNameOf(id, lang)}
            </button>
          ))}
        </div>
      )}
      {spoken.size > 0 && (
        <button type="button" className="parts" aria-expanded={open} onClick={() => setOpen(!open)}>
          {[...spoken].map((c) => `${nameOf(c.id, lang)} ${c.roll ?? ''}`.trim()).join(', ')}
        </button>
      )}
      {shown.length > 0 && (
        <div className="node-children">
          {shown.map(({ child, index }) => (
            <ResultNode key={`${index}-${child.id}`} node={child} path={[...path, index]} within={node.id} siblings={node.children.map((x) => x.id)} {...actions} onRemove={onRemove && node.roll !== undefined ? onRemove : undefined} />
          ))}
        </div>
      )}
    </div>
  );
}
