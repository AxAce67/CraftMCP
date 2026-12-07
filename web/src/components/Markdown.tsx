import { Fragment, type ReactNode } from 'react';
import { Link } from 'react-router';
import { Info, TriangleAlert } from 'lucide-react';
import { CodeBlock, cx } from './ui';

/**
 * A small Markdown renderer for the docs, written for what the docs use and nothing more:
 * headings (## Title {#id}), paragraphs, lists, fenced code (```yaml title="config.yml"), tables,
 * notes (> text, or > ! text for a warning), and directives (:::name) that pages fill in with components.
 * Everything is shown as text; there is no way to put HTML into a page.
 */

export interface Heading { id: string; text: string; level: 2 | 3 }

type Block =
  | { t: 'h'; level: 1 | 2 | 3; text: string; id: string }
  | { t: 'p'; text: string }
  | { t: 'ul' | 'ol'; items: string[] }
  | { t: 'code'; lang: string; title: string; body: string }
  | { t: 'table'; head: string[]; rows: string[][] }
  | { t: 'note'; warn: boolean; text: string }
  | { t: 'directive'; name: string };

const HEADING = /^(#{1,3})\s+(.*?)(?:\s+\{#([\w-]+)\})?\s*$/;

export function parse(source: string): Block[] {
  const lines = source.replace(/\r/g, '').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  let n = 0;
  const cells = (row: string) => row.trim().replace(/^\||\|$/g, '').split(/(?<!\\)\|/).map((c) => c.trim().replace(/\\\|/g, '|'));
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    const fence = /^```(\w*)(?:\s+title="([^"]*)")?\s*$/.exec(line);
    if (fence) {
      const body: string[] = [];
      for (i++; i < lines.length && !lines[i].startsWith('```'); i++) body.push(lines[i]);
      i++;
      blocks.push({ t: 'code', lang: fence[1], title: fence[2] ?? '', body: body.join('\n') });
      continue;
    }
    const dir = /^:::([\w-]+)\s*$/.exec(line);
    if (dir) { blocks.push({ t: 'directive', name: dir[1] }); i++; continue; }
    const h = HEADING.exec(line);
    if (h) {
      const level = h[1].length as 1 | 2 | 3;
      blocks.push({ t: 'h', level, text: h[2], id: h[3] ?? `s${++n}` });
      i++;
      continue;
    }
    if (line.startsWith('|')) {
      const rows: string[][] = [];
      for (; i < lines.length && lines[i].startsWith('|'); i++) {
        if (!/^\|[\s:|-]+\|?\s*$/.test(lines[i])) rows.push(cells(lines[i]));
      }
      blocks.push({ t: 'table', head: rows[0] ?? [], rows: rows.slice(1) });
      continue;
    }
    if (line.startsWith('>')) {
      const text: string[] = [];
      for (; i < lines.length && lines[i].startsWith('>'); i++) text.push(lines[i].replace(/^>\s?/, ''));
      const warn = text[0]?.startsWith('! ') ?? false;
      if (warn) text[0] = text[0].slice(2);
      blocks.push({ t: 'note', warn, text: text.join(' ') });
      continue;
    }
    const list = /^(\s*)([-*]|\d+\.)\s+/.exec(line);
    if (list) {
      const ordered = /\d/.test(list[2]);
      const items: string[] = [];
      for (; i < lines.length; i++) {
        const m = /^\s*([-*]|\d+\.)\s+(.*)$/.exec(lines[i]);
        if (m) items.push(m[2]);
        else if (lines[i].trim() && /^\s{2,}/.test(lines[i]) && items.length) items[items.length - 1] += ' ' + lines[i].trim();
        else break;
      }
      blocks.push({ t: ordered ? 'ol' : 'ul', items });
      continue;
    }
    const text: string[] = [];
    for (; i < lines.length && lines[i].trim() && !/^(#|```|:::|\||>|\s*([-*]|\d+\.)\s)/.test(lines[i]); i++) text.push(lines[i].trim());
    blocks.push({ t: 'p', text: text.join(' ') });
  }
  return blocks;
}

export function headings(blocks: Block[]): Heading[] {
  return blocks.flatMap((b) => (b.t === 'h' && b.level > 1 ? [{ id: b.id, text: plain(b.text), level: b.level as 2 | 3 }] : []));
}

export function title(blocks: Block[]): string {
  const h = blocks.find((b) => b.t === 'h' && b.level === 1);
  return h && h.t === 'h' ? plain(h.text) : '';
}

const plain = (s: string) => s.replace(/`([^`]+)`/g, '$1').replace(/\*\*([^*]+)\*\*/g, '$1').replace(/\[([^\]]+)\]\([^)]+\)/g, '$1');

/** `code`, **bold** and [links](/docs/x or https://...). */
export function Inline({ text }: { text: string }) {
  const out: ReactNode[] = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const k = out.length;
    if (m[1] !== undefined) out.push(<code key={k} className="rounded border border-line bg-code px-1 py-px font-mono text-[0.88em]">{m[1]}</code>);
    else if (m[2] !== undefined) out.push(<strong key={k} className="font-semibold text-fg">{m[2]}</strong>);
    else {
      const href = m[4];
      const cls = 'font-medium text-fg underline decoration-line-strong underline-offset-[3px] hover:decoration-fg';
      out.push(href.startsWith('/') || href.startsWith('#')
        ? <Link key={k} to={href} className={cls}><Inline text={m[3]} /></Link>
        : /^https:\/\//.test(href) ? <a key={k} href={href} className={cls}><Inline text={m[3]} /></a> : m[3]);
    }
    last = re.lastIndex;
  }
  if (last < text.length) out.push(text.slice(last));
  return <>{out.map((x, i) => <Fragment key={i}>{x}</Fragment>)}</>;
}

export function Markdown({ blocks, directives = {} }: { blocks: Block[]; directives?: Record<string, ReactNode> }) {
  return (
    <div className="space-y-4 text-[14.5px] leading-[1.75] text-fg/85">
      {blocks.map((b, i) => {
        switch (b.t) {
          case 'h':
            if (b.level === 1) return null;
            return b.level === 2
              ? <h2 key={i} id={b.id} className="scroll-mt-24 border-t border-line pt-10 text-[21px] leading-snug font-semibold tracking-[-0.015em] text-fg first:border-0 first:pt-0 [&:not(:first-child)]:mt-12"><Inline text={b.text} /></h2>
              : <h3 key={i} id={b.id} className="scroll-mt-24 pt-4 text-[16px] font-semibold text-fg"><Inline text={b.text} /></h3>;
          case 'p':
            return <p key={i} className="text-pretty"><Inline text={b.text} /></p>;
          case 'ul':
            return <ul key={i} className="list-disc space-y-1.5 pl-5 marker:text-muted">{b.items.map((x, j) => <li key={j}><Inline text={x} /></li>)}</ul>;
          case 'ol':
            return <ol key={i} className="list-decimal space-y-1.5 pl-5 marker:text-muted">{b.items.map((x, j) => <li key={j} className="pl-1"><Inline text={x} /></li>)}</ol>;
          case 'code':
            return <CodeBlock key={i} label={b.title || undefined}>{b.body}</CodeBlock>;
          case 'table':
            return (
              <div key={i} className="overflow-x-auto rounded-lg border border-line">
                <table className="w-full text-left text-[13.5px] leading-relaxed">
                  <thead className="bg-subtle text-[12.5px] text-muted">
                    <tr>{b.head.map((c, j) => <th key={j} className="border-b border-line px-4 py-2.5 font-medium whitespace-nowrap">{c}</th>)}</tr>
                  </thead>
                  <tbody>
                    {b.rows.map((r, j) => (
                      <tr key={j} className="border-b border-line last:border-0">
                        {r.map((c, k) => <td key={k} className={cx('px-4 py-2.5 align-top', k === 0 && 'whitespace-nowrap')}><Inline text={c} /></td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case 'note': {
            const Icon = b.warn ? TriangleAlert : Info;
            return (
              <div key={i} className={cx('flex gap-3 rounded-lg border px-4 py-3 text-[13.5px]', b.warn ? 'border-warn/30 bg-warn/5' : 'border-line bg-subtle')}>
                <Icon className={cx('mt-[5px] size-4 shrink-0', b.warn ? 'text-warn' : 'text-muted')} />
                <p><Inline text={b.text} /></p>
              </div>
            );
          }
          case 'directive':
            return <Fragment key={i}>{directives[b.name] ?? null}</Fragment>;
        }
      })}
    </div>
  );
}
