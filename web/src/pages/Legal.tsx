import { useEffect, useState } from 'react';
import { Link, useChooseLang } from '../components/links';
import { useI18n, useTitle, type Lang } from '../i18n';
import type { LegalText } from '../legal/types';
import { GITHUB } from '../components/layout';
import { cx } from '../components/ui';

const UPDATED = '2026-12-22';
const ISSUES = `${GITHUB}/issues`;

// Each language is loaded when its page is first shown.
const texts: Record<Lang, () => Promise<{ default: LegalText }>> = {
  ja: () => import('../legal/ja'),
  en: () => import('../legal/en'),
  'zh-CN': () => import('../legal/zh-CN'),
  'zh-TW': () => import('../legal/zh-TW'),
  ko: () => import('../legal/ko'),
  es: () => import('../legal/es'),
  fr: () => import('../legal/fr'),
  pt: () => import('../legal/pt'),
};

function useLegalText(): LegalText | null {
  const { lang } = useI18n();
  const [text, setText] = useState<{ lang: Lang; text: LegalText } | null>(null);
  useEffect(() => {
    let live = true;
    texts[lang]().then((m) => live && setText({ lang, text: m.default }), () => undefined);
    return () => {
      live = false;
    };
  }, [lang]);
  return text?.text ?? null;
}

function LegalPage({ which }: { which: 'terms' | 'privacy' }) {
  const choose = useChooseLang();
  const text = useLegalText();
  useTitle(text ? `${text[which].title} · CraftMCP` : undefined);
  if (!text) return <div className="min-h-[60vh]" />;
  const doc = text[which];
  const other = which === 'terms' ? { to: '/privacy', label: text.privacy.title } : { to: '/terms', label: text.terms.title };
  return (
    <div className="mx-auto grid max-w-[1120px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[200px_1fr]">
      <aside className="hidden lg:block">
        <nav className="sticky top-24 space-y-1 text-[13px]">
          {[{ to: '/terms', label: text.terms.title }, { to: '/privacy', label: text.privacy.title }].map((l) => (
            <Link key={l.to} to={l.to} className={cx('block border-l py-1 pl-3', l.to === other.to ? 'border-line text-muted hover:text-fg' : 'border-fg text-fg')}>{l.label}</Link>
          ))}
        </nav>
      </aside>
      <article className="max-w-[720px] min-w-0">
        <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.02em]">{doc.title}</h1>
        <p className="mt-2 text-[13px] text-muted">{text.updated.replace('{date}', UPDATED)}</p>
        {text.notice && (
          <p className="mt-6 rounded-md border border-line bg-subtle px-4 py-3 text-[13px] leading-relaxed text-muted">
            {text.notice}{' '}
            <button onClick={() => choose('ja')} className="text-accent hover:underline">{text.readOriginal}</button>
          </p>
        )}
        <p className="mt-6 text-[15px] leading-relaxed">{doc.lead}</p>
        <ol className="mt-10 space-y-9">
          {doc.sections.map((s, i) => (
            <li key={s.title}>
              <h2 className="text-[16px] font-semibold"><span className="mr-2 text-muted">{i + 1}.</span>{s.title}</h2>
              <div className="mt-2.5 space-y-2.5 text-[14px] leading-relaxed text-fg/85">
                {s.body.map((p, k) => Array.isArray(p) ? (
                  <ul key={k} className="list-disc space-y-1.5 pl-5 marker:text-muted">{p.map((x) => <li key={x}>{x}</li>)}</ul>
                ) : p === 'GITHUB_ISSUES' ? (
                  <p key={k}>{text.contact[0]}<a href={ISSUES} className="text-accent hover:underline">GitHub Issues</a>{text.contact[1]}</p>
                ) : <p key={k}>{p}</p>)}
              </div>
            </li>
          ))}
        </ol>
        <p className="mt-12 border-t border-line pt-5 text-[13px] text-muted">
          <Link to={other.to} className="text-accent hover:underline">{other.label}</Link>
        </p>
      </article>
    </div>
  );
}

export function Terms() {
  return <LegalPage which="terms" />;
}

export function Privacy() {
  return <LegalPage which="privacy" />;
}
