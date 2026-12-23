import { Fragment } from 'react';
import type { ReactNode } from 'react';

const TOKEN = /\[([^\]]+)\]\(([^)]+)\)|__(.+?)__|\*\*(.+?)\*\*|\*(.+?)\*/g;

interface Props {
  text: string;
  /** Devolve null para mostrar o link como texto simples. */
  renderLink?: (label: string, target: string, key: number) => ReactNode;
}

function inline(text: string, renderLink: Props['renderLink']): ReactNode[] {
  const out: ReactNode[] = [];
  let last = 0;
  for (const m of text.matchAll(TOKEN)) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = m.index;
    if (m[1]) {
      const target = m[2].replace(/^id:/, '');
      out.push(
        renderLink?.(m[1], target, key) ??
          (/^https?:/.test(target) ? <a key={key} href={target}>{m[1]}</a> : <Fragment key={key}>{m[1]}</Fragment>),
      );
    } else if (m[3] ?? m[4]) {
      out.push(<strong key={key}>{inline((m[3] ?? m[4])!, renderLink)}</strong>);
    } else {
      out.push(<em key={key}>{m[5]}</em>);
    }
    last = m.index + m[0].length;
  }
  out.push(text.slice(last));
  return out;
}

export function RichText({ text, renderLink }: Props) {
  return <>{inline(text, renderLink)}</>;
}

/** Subconjunto de Markdown usado pelos movimentos, regiões e novidades. */
export function Markdown({ text, renderLink }: Props) {
  const blocks: ReactNode[] = [];
  let items: string[] = [];
  const flush = () => {
    if (items.length) blocks.push(<ul key={blocks.length}>{items.map((s, i) => <li key={i}><RichText text={s} renderLink={renderLink} /></li>)}</ul>);
    items = [];
  };
  for (const line of text.split('\n')) {
    const item = /^\s*[-*•]\s+(.*)/.exec(line);
    if (item) {
      items.push(item[1]);
      continue;
    }
    flush();
    const heading = /^(#{1,6})\s+(.*)/.exec(line);
    if (heading) blocks.push(heading[1].length <= 2 ? <h3 key={blocks.length}>{heading[2]}</h3> : <h4 key={blocks.length}><RichText text={heading[2]} renderLink={renderLink} /></h4>);
    else if (line.trim() && !/^(-{3,}|\{\{.*\}\})$/.test(line.trim())) blocks.push(<p key={blocks.length}><RichText text={line} renderLink={renderLink} /></p>);
  }
  flush();
  return <>{blocks}</>;
}
