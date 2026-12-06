import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check, Copy, Loader2 } from 'lucide-react';
import { useI18n } from '../i18n';
import { brands, type BrandName } from './brands';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

/** The mark: an isometric block, drawn in the text colour. */
// The mark: four bars turning around the middle (branding/build.py draws the same shape on a 744 square).
const GLYPH = 'M0 0H328A158 158 0 0 1 486 158V228H0Z M516 0H744V328A158 158 0 0 1 586 486H516Z '
  + 'M258 516H744V744H416A158 158 0 0 1 258 586Z M158 258H228V744H0V416A158 158 0 0 1 158 258Z';

/** The mark on its tile, as in the app icon. */
export function Logo({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 1024 1024" aria-hidden="true" className="block shrink-0">
      <rect width="1024" height="1024" rx="106" fill="currentColor" />
      <path d={GLYPH} transform="translate(140 140)" fill="var(--bg)" />
    </svg>
  );
}

/** The mark and the name, as drawn in branding/source/logo.svg. */
export function Wordmark({ height = 20, white = false }: { height?: number; white?: boolean }) {
  return <img src={white ? '/brand/logo-white.svg' : '/brand/logo.svg'} alt="CraftMCP" style={{ height }} className="block w-auto shrink-0" />;
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'danger-outline';

const variants: Record<Variant, string> = {
  primary: 'bg-fg text-bg border-fg hover:bg-[#2b2b2b]',
  secondary: 'bg-card text-fg border-line-strong hover:bg-subtle',
  ghost: 'bg-transparent text-muted border-transparent hover:text-fg hover:bg-subtle',
  danger: 'bg-danger text-white border-danger hover:opacity-90',
  'danger-outline': 'bg-card text-danger border-line-strong hover:bg-danger-soft hover:border-danger/40',
};
const sizes = { sm: 'h-7 px-2.5 text-[13px]', md: 'h-8 px-3 text-[13px]', lg: 'h-10 px-4 text-sm' };
const base = 'inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md border font-medium whitespace-nowrap transition-colors';

export function Button({ variant = 'secondary', size = 'md', busy, className, children, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: keyof typeof sizes; busy?: boolean }) {
  return (
    <button
      {...rest}
      disabled={rest.disabled || busy}
      className={cx(base, 'disabled:cursor-not-allowed disabled:opacity-50', sizes[size], variants[variant], className)}
    >
      {busy && <Loader2 className="size-3.5 animate-spin" />}
      {children}
    </button>
  );
}

/** A link styled like a button. */
export function buttonClass(variant: Variant = 'secondary', size: keyof typeof sizes = 'md'): string {
  return cx(base, sizes[size], variants[variant]);
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-md border border-line bg-card', className)}>{children}</div>;
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'red' | 'amber' | 'blue' }) {
  const tones = {
    neutral: 'border-line-strong text-fg/80',
    red: 'border-danger/30 text-danger',
    amber: 'border-warn/30 text-warn',
    blue: 'border-accent/30 text-accent',
  };
  return <span className={cx('inline-flex h-5 items-center gap-1 rounded border bg-card px-1.5 text-xs leading-none font-medium whitespace-nowrap', tones[tone])}>{children}</span>;
}

export function LevelBadge({ level }: { level: string }) {
  const { t } = useI18n();
  const key = (['read', 'modify', 'command', 'dangerous'].includes(level) ? `level.${level}` : null) as
    'level.read' | 'level.modify' | 'level.command' | 'level.dangerous' | null;
  return <Badge tone={level === 'dangerous' ? 'red' : level === 'command' ? 'amber' : 'neutral'}>{key ? t(key) : level}</Badge>;
}

export function Status({ online, label }: { online: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
      <span className={cx('size-2 rounded-full', online ? 'bg-ok' : 'bg-line-strong')} />
      <span className={online ? 'text-fg' : 'text-muted'}>{label}</span>
    </span>
  );
}

export function useCopy(): [boolean, (text: string) => void] {
  const [copied, setCopied] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  return [copied, (text: string) => {
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(false), 1600);
    });
  }];
}

/** A value with a copy button, e.g. the MCP URL. */
export function CopyField({ value, className }: { value: string; className?: string }) {
  const { t } = useI18n();
  const [copied, copy] = useCopy();
  return (
    <div className={cx('flex h-9 items-center rounded-md border border-line-strong bg-card', className)}>
      <code className="min-w-0 flex-1 truncate px-3 font-mono text-[13px]">{value}</code>
      <button
        onClick={() => copy(value)}
        className="inline-flex h-full items-center gap-1.5 border-l border-line-strong px-3 text-[13px] font-medium text-fg hover:bg-subtle"
      >
        {copied ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
        {copied ? t('common.copied') : t('common.copy')}
      </button>
    </div>
  );
}

/** A block of code or commands with a copy button. */
export function CodeBlock({ children, label }: { children: string; label?: string }) {
  const [copied, copy] = useCopy();
  return (
    <div className="group relative overflow-hidden rounded-md border border-line bg-code">
      {label && <div className="border-b border-line px-3 py-1.5 font-mono text-xs text-muted">{label}</div>}
      <pre className="overflow-x-auto px-3.5 py-3 font-mono text-[13px] leading-relaxed"><code>{children}</code></pre>
      <button
        onClick={() => copy(children)}
        aria-label="Copy"
        className={cx('absolute right-2 rounded p-1.5 text-muted opacity-0 transition group-hover:opacity-100 hover:bg-card hover:text-fg focus:opacity-100', label ? 'top-9' : 'top-2')}
      >
        {copied ? <Check className="size-3.5 text-ok" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  );
}

export function Spinner() {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2 py-8 text-[13px] text-muted">
      <Loader2 className="size-3.5 animate-spin" /> {t('common.loading')}
    </div>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p className="rounded-md border border-danger/25 bg-danger-soft px-3 py-2 text-[13px] text-danger">{children}</p>;
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cx('h-9 w-full rounded-md border border-line-strong bg-card px-3 text-sm text-fg outline-none transition',
        'placeholder:text-muted/70 focus:border-fg/45 focus:ring-3 focus:ring-black/[0.05]', props.className)}
    />
  );
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cx('select h-8 rounded-md border border-line-strong bg-card px-2.5 text-[13px] text-fg outline-none transition hover:border-fg/30 focus:border-fg/45', props.className)}
    />
  );
}

/** A modal dialog; with onConfirm it asks to confirm something. */
export function Dialog({ open, title, children, onClose, onConfirm, confirmLabel, confirmVariant = 'danger', busy, confirmDisabled }: {
  open: boolean; title: string; children: ReactNode; onClose: () => void;
  onConfirm?: () => void; confirmLabel?: string; confirmVariant?: Variant; busy?: boolean; confirmDisabled?: boolean;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const { t } = useI18n();
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[min(460px,calc(100vw-32px))] rounded-lg border border-line bg-card p-0 text-fg shadow-[0_16px_48px_-12px_rgba(0,0,0,0.25)] backdrop:bg-black/30"
    >
      <div className="px-5 pt-5 pb-4">
        <h3 className="text-[15px] font-semibold">{title}</h3>
        <div className="mt-2 text-[13px] text-muted">{children}</div>
      </div>
      <div className="flex justify-end gap-2 border-t border-line bg-subtle px-5 py-3">
        <Button onClick={onClose}>{onConfirm ? t('server.cancel') : t('common.close')}</Button>
        {onConfirm && <Button variant={confirmVariant} busy={busy} disabled={confirmDisabled} onClick={onConfirm}>{confirmLabel}</Button>}
      </div>
    </dialog>
  );
}

export function Avatar({ name, image, size = 28 }: { name: string; image?: string | null; size?: number }) {
  if (image) return <img src={image} alt="" width={size} height={size} className="rounded-full" referrerPolicy="no-referrer" />;
  return (
    <span
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-[#e9e9e6] font-semibold text-fg/70 uppercase"
    >
      {(name || '?').slice(0, 1)}
    </span>
  );
}

export function GithubIcon({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="currentColor" d="M12 .5a11.5 11.5 0 0 0-3.6 22.4c.6.1.8-.3.8-.6v-2c-3.2.7-3.9-1.4-3.9-1.4-.5-1.3-1.3-1.7-1.3-1.7-1-.7.1-.7.1-.7 1.2.1 1.8 1.2 1.8 1.2 1 1.8 2.7 1.3 3.4 1 .1-.8.4-1.3.7-1.6-2.6-.3-5.3-1.3-5.3-5.7 0-1.3.5-2.3 1.2-3.1-.1-.3-.5-1.5.1-3.1 0 0 1-.3 3.2 1.2a11 11 0 0 1 5.8 0c2.2-1.5 3.2-1.2 3.2-1.2.6 1.6.2 2.8.1 3.1.8.8 1.2 1.8 1.2 3.1 0 4.4-2.7 5.4-5.3 5.7.4.4.8 1.1.8 2.2v3.2c0 .3.2.7.8.6A11.5 11.5 0 0 0 12 .5Z" />
    </svg>
  );
}

export function DiscordIcon({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="currentColor" d="M20.3 4.4A19.8 19.8 0 0 0 15.4 3l-.6 1.3a18.4 18.4 0 0 0-5.6 0L8.6 3a19.7 19.7 0 0 0-4.9 1.5C.6 9.1-.3 13.6.1 18a19.9 19.9 0 0 0 6 3l1.3-2a13 13 0 0 1-2-1l.5-.4a14.2 14.2 0 0 0 12.2 0l.5.4c-.6.4-1.3.7-2 1l1.3 2a19.8 19.8 0 0 0 6-3c.5-5.1-.8-9.6-3.6-13.6ZM8 15.3c-1.2 0-2.2-1.1-2.2-2.4S6.8 10.5 8 10.5s2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Zm8 0c-1.2 0-2.2-1.1-2.2-2.4s1-2.4 2.2-2.4 2.2 1.1 2.2 2.4-1 2.4-2.2 2.4Z" />
    </svg>
  );
}

/** Google's "G" in its own colors, as its sign-in guidelines ask. */
export function GoogleIcon({ className = 'size-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.2-2.1 3.5-5.1 3.5-8.8Z" />
      <path fill="#34A853" d="M12 24c3.2 0 6-1.1 7.9-2.9l-3.9-3a7.2 7.2 0 0 1-10.7-3.8H1.3v3.1A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6H1.3a12 12 0 0 0 0 10.8l4-3.1Z" />
      <path fill="#EA4335" d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1A7.2 7.2 0 0 1 12 4.8Z" />
    </svg>
  );
}

export const SOCIAL_NAMES = { discord: 'Discord', github: 'GitHub', google: 'Google' } as const;

export function SocialIcon({ provider, className = 'size-4' }: { provider: 'discord' | 'github' | 'google'; className?: string }) {
  return provider === 'discord' ? <DiscordIcon className={className} /> : provider === 'github' ? <GithubIcon className={className} /> : <GoogleIcon className={className} />;
}

/** Tables: a header row in small grey text and thin row lines, like an admin console. */
export const table = {
  wrap: 'overflow-x-auto',
  table: 'w-full text-[13px]',
  th: 'h-9 border-b border-line px-4 text-left text-xs font-medium whitespace-nowrap text-muted first:pl-5 last:pr-5',
  td: 'border-b border-line px-4 py-3 align-middle first:pl-5 last:pr-5',
  row: 'group last:[&>td]:border-b-0',
};

/** Text where `backticks` mark code, so commands and paths stand out in translated strings. */
export function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split(/`([^`]+)`/).map((part, i) => i % 2
        ? <code key={i} className="rounded border border-line bg-code px-1 py-px font-mono text-[0.9em]">{part}</code>
        : part)}
    </>
  );
}

/** A soft shadow for things that sit on top of the page. */
export const lift = 'shadow-[0_1px_2px_rgba(0,0,0,0.04),0_8px_20px_-14px_rgba(0,0,0,0.12)]';

/** A brand mark (Claude, ChatGPT, …), drawn in the text colour. */
export function Mark({ name, className = 'size-5' }: { name: BrandName; className?: string }) {
  const b = brands[name];
  return (
    <svg viewBox={b.viewBox} className={cx('shrink-0', className)} aria-hidden="true">
      {b.paths.map((d, i) => <path key={i} d={d} fill="currentColor" fillRule={b.evenOdd ? 'evenodd' : undefined} clipRule={b.evenOdd ? 'evenodd' : undefined} />)}
    </svg>
  );
}

/** The mark for an AI client, guessed from the name it registered with. */
export function clientMark(name: string): BrandName | null {
  const n = name.toLowerCase();
  if (n.includes('claude')) return 'claude';
  if (n.includes('chatgpt') || n.includes('openai')) return 'openai';
  if (n.includes('codex')) return 'codex';
  if (n.includes('gemini')) return 'gemini';
  if (n.includes('cursor')) return 'cursor';
  if (n.includes('copilot')) return 'copilot';
  if (n.includes('visual studio code') || n.includes('vscode') || n.includes('vs code')) return 'vscode';
  if (n.includes('windsurf')) return 'windsurf';
  if (n.includes('cline')) return 'cline';
  return null;
}

/** An AI app: its icon if it has one, else its brand mark, else its initial. */
export function AppIcon({ name, icon, size = 24 }: { name: string; icon?: string | null; size?: number }) {
  if (icon) return <img src={icon} alt="" width={size} height={size} className="shrink-0 rounded border border-line" />;
  const mark = clientMark(name);
  if (mark) {
    return (
      <span style={{ width: size, height: size }} className="inline-flex shrink-0 items-center justify-center rounded border border-line bg-subtle text-fg/80">
        <Mark name={mark} className="size-[60%]" />
      </span>
    );
  }
  return <Avatar name={name} size={size} />;
}
