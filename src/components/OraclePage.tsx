import { useState } from 'react';
import { FaArrowLeft, FaChevronDown, FaChevronRight } from 'react-icons/fa';
import { forRegion, getTable, nodes, references, resolveId } from '../engine/data';
import { numbered } from '../engine/numbering';
import { recipeForCollection } from '../engine/recipes';
import { nameOf, plain, rowDetail, rowText } from '../engine/text';
import type { CollectionNode, Language, Region, RollNode, TableNode } from '../engine/types';
import { useI18n } from '../i18n/context';
import { hrefFor } from '../state/useRoute';
import { D10Icon } from './D10Icon';
import { OracleIcon } from './icons';
import { RichText } from './RichText';
import { Scene } from './Scene';
import { ShareButton } from './ShareButton';
import { StarButton } from './StarButton';

export interface OracleActions {
  region: Region;
  latest?: RollNode;
  favorites: string[];
  onFavorite: (id: string) => void;
  onRoll: (id: string) => void;
  onReference: (id: string) => void;
}

function Rows({ table, actions }: { table: TableNode; actions: OracleActions }) {
  const { lang } = useI18n();
  const hit = actions.latest?.id === table.id ? actions.latest.row : undefined;
  // Linhas sem faixa (só leitura) vão para o fim, sem número.
  const rows = [...numbered(table, lang), ...table.rows.filter((r) => r.min == null).map((row) => ({ min: null, max: null, row }))];
  return (
    <table className="rows">
      <tbody>
        {rows.map(({ min, max, row: r }, i) => {
          const detail = rowDetail(table.id, r, lang);
          const renderLink = (label: string, target: string, key: number) => {
            const id = resolveId(target, table.id);
            if (!id) return null;
            return references.has(id)
              ? <button key={key} type="button" className="link link-read" onClick={() => actions.onReference(id)}>{label}</button>
              : <button key={key} type="button" className="link" onClick={() => actions.onRoll(id)}>{label}</button>;
          };
          return (
            <tr key={i} className={r.min != null && r.min === hit ? 'row-hit' : undefined}>
              <th scope="row">{min == null ? '—' : max !== min ? `${min}–${max}` : min}</th>
              <td>
                <RichText text={rowText(table.id, r, lang)} renderLink={renderLink} />
                {detail && <span className="row-detail"><RichText text={detail} renderLink={renderLink} /></span>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/** Três resultados espalhados pela tabela, para dar o gosto dela antes de rolar. */
function sample(table: TableNode, lang: Language): string {
  const rows = table.rows.filter((r) => r.min != null && !r.text.includes(']('));
  const picks = [0.15, 0.5, 0.85].map((f) => rows[Math.floor(f * rows.length)]).filter(Boolean);
  return [...new Set(picks.map((r) => plain(rowText(table.id, r, lang))))].join(', ');
}

export function TableItem({ id, title, open: initial = false, actions }: { id: string; title?: string; open?: boolean; actions: OracleActions }) {
  const { lang, t } = useI18n();
  const [open, setOpen] = useState(initial);
  const table = getTable(id);
  const name = title ?? nameOf(id, lang);
  const starred = actions.favorites.includes(id);
  const { recommended } = table;
  const taste = open ? '' : sample(table, lang);
  return (
    <li className="table-item">
      <div className="table-line">
        <button type="button" className="table-roll" aria-label={t('table.rollNamed', { name })} onClick={() => actions.onRoll(id)}>
          <span className="badge"><D10Icon /></span>
          <span>
            <strong>{name}</strong>
            {taste && <small className="taste">{taste}</small>}
            {recommended && recommended.max > 1 && <small>{t('table.recommended', recommended)}</small>}
          </span>
        </button>
        <StarButton name={name} on={starred} onToggle={() => actions.onFavorite(id)} />
        <button type="button" className="icon-button" aria-expanded={open} aria-label={`${t(open ? 'table.hide' : 'table.show')}: ${name}`} title={t(open ? 'table.hide' : 'table.show')} onClick={() => setOpen(!open)}>
          <FaChevronDown aria-hidden className="chevron" />
        </button>
      </div>
      {open && <Rows table={table} actions={actions} />}
    </li>
  );
}

/** O que há dentro do grupo, para saber antes de abrir. */
function inside(id: string, lang: Language): string {
  const node = nodes.get(id);
  return node?.kind === 'collection' ? node.children.map((c) => nameOf(c, lang)).join(', ') : '';
}

/** "Rolar tudo" só onde as tabelas se completam; em listas de alternativas não faz sentido. */
function canRollAll(id: string): boolean {
  const node = nodes.get(id);
  return node?.kind === 'collection' && !node.byRegion
    && (!!recipeForCollection(id) || node.children.filter((c) => nodes.get(c)?.kind === 'table').length > 1)
    && !/\/(moves|threat|name|place|settlement\/name|misc|core|campaign_launch|turning_point|ask_the_oracle|basic_form|delve_the_depths)$/.test(id);
}

/** Até aqui os grupos abrem na própria página; mais que isso, viram links. */
const MAX_OPEN_GROUPS = 2;

function TableList({ ids, actions }: { ids: string[]; actions: OracleActions }) {
  const { lang } = useI18n();
  // Tabelas soltas e coleções por região ("Missão") entram na mesma lista.
  const tables = ids.map((c) => ({ id: forRegion(c, actions.region), title: nameOf(c, lang) })).filter((c) => nodes.get(c.id)?.kind === 'table');
  return tables.length > 0 && <ul className="table-list">{tables.map((c) => <TableItem key={c.id} {...c} actions={actions} />)}</ul>;
}

/** Tabelas para rolar; depois os grupos, abertos se forem poucos. */
export function OraclePage({ id, actions }: { id: string; actions: OracleActions }) {
  const { lang, t } = useI18n();
  const node = nodes.get(id);
  if (!node) return null;
  const parent = node.parent;
  const kids = node.kind === 'collection' ? node.children : [];
  const groups = kids.filter((c) => {
    const n = nodes.get(c);
    return n?.kind === 'collection' && !n.byRegion;
  });

  return (
    <section className="page" aria-labelledby="page-title">
      <Scene game={node.game} className="scene-page">
        <div className="scene-title">
          <a className="back" href={hrefFor(parent ? { view: 'oracle', id: parent } : { view: 'home' })}>
            <FaArrowLeft aria-hidden /> {parent ? nameOf(parent, lang) : t('nav.oracles')}
          </a>
          <h1 id="page-title" tabIndex={-1}>{nameOf(id, lang)}</h1>
        </div>
        <ShareButton title={nameOf(id, lang)} />
        {canRollAll(id) && (
          <button type="button" className="roll-all" onClick={() => actions.onRoll(id)}>
            <D10Icon /> <span>{t('table.rollAll')}</span>
          </button>
        )}
      </Scene>
      {node.kind === 'table' && <ul className="table-list"><TableItem id={id} open actions={actions} /></ul>}
      <TableList ids={kids} actions={actions} />
      {groups.length <= MAX_OPEN_GROUPS ? groups.map((g) => (
        <section key={g} className="open-group" aria-label={nameOf(g, lang)}>
          <header>
            <h2>{nameOf(g, lang)}</h2>
            {canRollAll(g) && <button type="button" className="chip" aria-label={t('table.rollNamed', { name: nameOf(g, lang) })} onClick={() => actions.onRoll(g)}><D10Icon /> {t('table.rollAll')}</button>}
          </header>
          <TableList ids={(nodes.get(g) as CollectionNode).children} actions={actions} />
        </section>
      )) : (
        <ul className="group-list">
          {groups.map((g) => (
            <li key={g}>
              <a className="table-group" href={hrefFor({ view: 'oracle', id: g })}>
                <span className="badge"><OracleIcon id={g} /></span>
                <span>
                  <strong>{nameOf(g, lang)}</strong>
                  <small className="taste">{inside(g, lang)}</small>
                </span>
                <FaChevronRight aria-hidden className="go" />
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
