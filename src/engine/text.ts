import { delveDangerTranslations, delveFeatureTranslations } from '../i18n/oracleTranslations/delveFeatures';
import { oracleTranslations } from '../i18n/oracleTranslations';
import { referenceTranslations } from '../i18n/oracleTranslations/references';
import { translate } from '../i18n/strings';
import type { StringKey } from '../i18n/strings';
import { isCancelled, resultOf, rolledScore, scoreOf } from './action';
import type { ActionRoll } from './action';
import { nodes, references, resolveId, siteDomains, siteThemes } from './data';
import type { SiteCard } from './data';
import { rowFor } from './roll';
import type { Language, LogEntry, OracleRow, Reference, RollNode } from './types';

const LINK = /\[([^\]]+)\]\(id:([^)]+)\)/g;

export function cardFor(id: string): SiteCard | undefined {
  const m = /^delve\/(site_themes|site_domains)\/([^/]+)/.exec(id);
  return m ? (m[1] === 'site_themes' ? siteThemes : siteDomains).get(m[2]) : undefined;
}

export function cardName(card: SiteCard, lang: Language) {
  return lang === 'pt' ? (card.name_pt ?? oracleTranslations[card.id]?.name ?? card.name) : card.name;
}

export function cardText(card: SiteCard, lang: Language) {
  return lang === 'pt' ? (card.text_pt ?? oracleTranslations[card.id]?.text ?? card.text) : card.text;
}

export function nameOf(id: string, lang: Language): string {
  if (id.startsWith('recipe:')) return translate(lang, `recipe.${id.slice(7)}` as StringKey);
  if (id.endsWith('/features') || id.endsWith('/dangers')) {
    return translate(lang, id.endsWith('/features') ? 'delve.feature' : 'delve.danger');
  }
  const card = cardFor(id);
  if (card) return cardName(card, lang);
  const original = nodes.get(id)?.name ?? references.get(id)?.name ?? id;
  return lang === 'pt' ? (oracleTranslations[id]?.name ?? original) : original;
}

/** Nome com contexto: "Mundo Vital: Atmosfera", "Comunidade: Área". */
export function fullNameOf(id: string, lang: Language): string {
  const parent = nodes.get(id)?.parent;
  const name = nameOf(id, lang);
  if (!parent) return name;
  const parentName = nameOf(parent, lang);
  return name.toLowerCase().includes(parentName.toLowerCase()) ? name : `${parentName}: ${name}`;
}

/**
 * Nome dentro de um resultado. O contexto só entra onde faz falta: "Terminal"
 * sozinho não diz nada, "População: Terminal" diz.
 */
export function labelOf(id: string, lang: Language, within?: string): string {
  const parent = nodes.get(id)?.parent;
  if (!within) return fullNameOf(id, lang);
  const group = parent && parent !== within ? nodes.get(parent) : undefined;
  return group?.kind === 'collection' && group.variants ? fullNameOf(id, lang) : nameOf(id, lang);
}

export function rowText(id: string, row: OracleRow, lang: Language): string {
  if (lang === 'pt') {
    if (row.text_pt) return row.text_pt;
    if (id.endsWith('/features')) return delveFeatureTranslations[row.text] ?? row.text;
    if (id.endsWith('/dangers')) return delveDangerTranslations[row.text] ?? row.text;
    if (row.min != null) return oracleTranslations[id]?.rows?.[row.min] ?? row.text;
    // Linha sem faixa (não rolável): "--" nos dados, traduzida pelo destino do link.
    return row.text.replace(LINK, (_, label, target) => {
      const resolved = resolveId(target);
      return `[${resolved ? nameOf(resolved, lang) : label}](id:${target})`;
    });
  }
  // O Datasworn corta "Camp or outpost" no meio.
  return row.text === 'Camp or' ? 'Camp or outpost' : row.text;
}

export function rowDetail(id: string, row: OracleRow, lang: Language): string {
  const original = (row.text2 ?? '').replace(/\[([^\]]+)\]\(id:[^)]*\/assets\/[^)]*\)/g, '$1');
  if (lang === 'pt' && row.min != null) return oracleTranslations[id]?.details?.[row.min] ?? original;
  return original;
}

export function referenceFor(id: string, lang: Language): Reference | null {
  const original = references.get(id);
  if (!original) return null;
  const pt = lang === 'pt' ? referenceTranslations[id] : undefined;
  return { ...original, ...pt };
}

export const plain = (text: string) => text.replace(LINK, '$1').replace(/__|\*/g, '');

/** Pares que formam um nome só. Em português o substantivo vem primeiro. */
const COMPOSED: Record<string, (parts: string[], lang: Language) => string> = {
  'classic/collections/oracles/settlement/quick_name': ([a, b], lang) => (lang === 'pt' ? `${b} ${a}` : `${a}${b}`),
  'starforged/collections/oracles/space/sector_name': ([a, b], lang) => (lang === 'pt' ? `${b} ${a}` : `${a} ${b}`),
  'starforged/collections/oracles/characters/name': ([given, callsign, family], lang) =>
    lang === 'pt' ? `${given} “${callsign}” ${family}` : `${given} “${callsign}” ${family}`,
};

/**
 * Frase pronta do resultado. Links que já foram rolados viram o texto que saiu:
 * "[Ação] + [Tema]" aparece como "Proteger + Memória".
 */
export function resultText(node: RollNode, lang: Language): string {
  return compose(node, lang).text;
}

function compose(node: RollNode, lang: Language): { text: string; used: Set<RollNode> } {
  const composed = COMPOSED[node.id];
  if (composed && node.children.length >= 2) {
    return { text: composed(node.children.map((c) => plain(resultText(c, lang))), lang), used: new Set(node.children) };
  }
  const used = new Set<RollNode>();
  const table = nodes.get(node.id);
  const row = table?.kind === 'table' ? rowFor(table, node.row) : undefined;
  if (!row) return { text: '', used };
  const text = rowText(node.id, row, lang).replace(LINK, (whole, _label, target) => {
    const resolved = resolveId(target, node.id);
    const child = node.children.find((c) => !used.has(c) && (c.id === resolved || nodes.get(c.id)?.parent === resolved));
    const childText = child && plain(resultText(child, lang));
    // Coleção rolada não tem frase própria: o link continua no lugar.
    if (!child || !childText) return whole;
    used.add(child);
    // Tipo de facção e afins: o rótulo do link informa tanto quanto o resultado.
    const isPart = /\/name\/template$|\/site_name\//.test(node.id) || row.text.replace(LINK, '').trim() !== '';
    return isPart ? childText : `${nameOf(child.id, lang)}: ${childText}`;
  });
  return { text, used };
}

/** Filhos que a frase do resultado já diz por inteiro: mostrar de novo é ruído. */
export function spokenChildren(node: RollNode, lang: Language): Set<RollNode> {
  const { used } = compose(node, lang);
  return new Set([...used].filter((c) => spokenChildren(c, lang).size === c.children.length));
}

/** Texto puro para copiar e exportar. */
export function toPlainText(node: RollNode, lang: Language, depth = 0, within?: string): string {
  const text = plain(resultText(node, lang));
  const roll = node.roll === undefined ? '' : ` (${node.roll})`;
  const line = `${'  '.repeat(depth)}${depth ? '- ' : ''}${labelOf(node.id, lang, within)}${roll}${text ? `: ${text}` : ''}`;
  return [line, ...node.children.map((c) => toPlainText(c, lang, depth + 1, node.id))].join('\n');
}

export const actionTitle = (r: ActionRoll, lang: Language) => r.move?.title[lang] ?? translate(lang, `roll.${r.kind}`);

const plus = (n: number) => (n < 0 ? ` − ${-n}` : ` + ${n}`);

/** A conta por extenso: "4 + 2 + 1 = 7 contra 3 e 9". */
export function actionMath(r: ActionRoll, lang: Language): string {
  const [a, b] = r.challenge;
  const sum = r.kind === 'progress' ? '' : `${isCancelled(r) ? 0 : r.action}${r.stat ? plus(r.value) : ''}${r.adds ? plus(r.adds) : ''} = `;
  const burned = r.burned === undefined ? '' : ` ${translate(lang, 'roll.burned', { n: r.burned })}`;
  const match = a === b ? ` (${translate(lang, 'delve.match')})` : '';
  return `${sum}${translate(lang, 'delve.objective.dice', { score: r.burned === undefined ? scoreOf(r) : rolledScore(r), a, b })}${match}${burned}`;
}

function actionText(r: ActionRoll, lang: Language): string {
  const stat = r.stat ? ` (+${translate(lang, `stat.${r.stat}`)})` : '';
  return `${actionTitle(r, lang)}${stat}: ${translate(lang, `delve.${resultOf(r)}`)}\n${actionMath(r, lang)}`;
}

/** Jogada inteira em texto: pergunta, resultado e anotação. */
export const entryText = (e: LogEntry, lang: Language) =>
  ('roll' in e ? [actionText(e.roll, lang), e.note] : [e.question, toPlainText(e.root, lang), e.note]).filter(Boolean).join('\n');

/** Diário em Markdown, do mais antigo ao mais novo, separado por dia. */
export function toJournal(entries: LogEntry[], title: string, lang: Language): string {
  const locale = lang === 'pt' ? 'pt-BR' : 'en';
  const out = [`# ${title}`];
  let day = '';
  for (const e of [...entries].reverse()) {
    const at = new Date(e.at);
    const today = at.toLocaleDateString(locale, { dateStyle: 'long' });
    if (today !== day) out.push(`## ${(day = today)}`);
    out.push(`### ${at.toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })} ${'roll' in e ? actionTitle(e.roll, lang) : fullNameOf(e.root.id, lang)}`);
    if ('question' in e && e.question) out.push(`> ${e.question}`);
    out.push(('roll' in e ? actionText(e.roll, lang) : toPlainText(e.root, lang)).replace(/^( *)(?=\S)/gm, '$1- '));
    if (e.note) out.push(e.note);
  }
  return `${out.join('\n\n')}\n`;
}
