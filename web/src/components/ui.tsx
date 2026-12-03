import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Check, Copy, Loader2 } from 'lucide-react';
import { useI18n } from '../i18n';

export function cx(...parts: (string | false | null | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

/** The mark: an isometric block with a connection point at its centre. */
export function Logo({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 4.5 26.5 10.5v11L16 27.5 5.5 21.5v-11z" fill="var(--accent-soft)" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" />
      <path d="M5.5 10.5 16 16.5l10.5-6M16 16.5v11" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="16" cy="16.5" r="2.4" fill="var(--accent)" />
    </svg>
  );
}

export function Wordmark() {
  return (
    <span className="inline-flex items-center gap-2 font-semibold tracking-tight text-fg">
      <Logo />
      CraftMCP
    </span>
  );
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

const variants: Record<Variant, string> = {
  primary: 'bg-accent text-accent-fg hover:opacity-90 border-transparent',
  secondary: 'bg-card text-fg border-line-strong hover:bg-subtle',
  ghost: 'bg-transparent text-muted border-transparent hover:text-fg hover:bg-subtle',
  danger: 'bg-danger text-white border-transparent hover:opacity-90',
};

export function Button({ variant = 'secondary', size = 'md', busy, className, children, ...rest }:
  ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant; size?: 'sm' | 'md' | 'lg'; busy?: boolean }) {
  const sizes = { sm: 'h-8 px-3 text-[13px]', md: 'h-9 px-4 text-sm', lg: 'h-11 px-5 text-[15px]' };
  return (
    <button
      {...rest}
      disabled={rest.disabled || busy}
      className={cx('inline-flex items-center justify-center gap-2 rounded-lg border font-medium transition',
        'disabled:cursor-not-allowed disabled:opacity-50', sizes[size], variants[variant], className)}
    >
      {busy && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  );
}

/** A link styled like a button. */
export function buttonClass(variant: Variant = 'secondary', size: 'md' | 'lg' = 'md'): string {
  return cx('inline-flex items-center justify-center gap-2 rounded-lg border font-medium transition',
    size === 'lg' ? 'h-11 px-5 text-[15px]' : 'h-9 px-4 text-sm', variants[variant]);
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cx('rounded-xl border border-line bg-card', className)}>{children}</div>;
}

export function CardHeader({ title, description, action }: { title: ReactNode; description?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
      <div>
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {description && <p className="mt-0.5 text-[13px] text-muted">{description}</p>}
      </div>
      {action}
    </div>
  );
}

export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'green' | 'red' | 'amber' }) {
  const tones = {
    neutral: 'bg-subtle text-muted border-line',
    green: 'bg-accent-soft text-accent border-transparent',
    red: 'bg-danger-soft text-danger border-transparent',
    amber: 'bg-warn-soft text-warn border-transparent',
  };
  return <span className={cx('inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-xs font-medium', tones[tone])}>{children}</span>;
}

export function LevelBadge({ level }: { level: string }) {
  const { t } = useI18n();
  const tone = level === 'dangerous' ? 'red' : level === 'command' ? 'amber' : level === 'modify' ? 'green' : 'neutral';
  const key = (['read', 'modify', 'command', 'dangerous'].includes(level) ? `level.${level}` : null) as
    'level.read' | 'level.modify' | 'level.command' | 'level.dangerous' | null;
  return <Badge tone={tone}>{key ? t(key) : level}</Badge>;
}

export function StatusDot({ online }: { online: boolean }) {
  return (
    <span className="relative inline-flex size-2">
      {online && <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-40" />}
      <span className={cx('relative inline-flex size-2 rounded-full', online ? 'bg-accent' : 'bg-line-strong')} />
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
export function CopyField({ value }: { value: string }) {
  const { t } = useI18n();
  const [copied, copy] = useCopy();
  return (
    <div className="flex items-center gap-2 rounded-lg border border-line bg-code py-1.5 pr-1.5 pl-3">
      <code className="min-w-0 flex-1 truncate font-mono text-[13px]">{value}</code>
      <button
        onClick={() => copy(value)}
        className="inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-xs font-medium text-muted transition hover:bg-card hover:text-fg"
      >
        {copied ? <Check className="size-3.5 text-accent" /> : <Copy className="size-3.5" />}
        {copied ? t('common.copied') : t('common.copy')}
      </button>
    </div>
  );
}

/** A block of code or commands with a copy button. */
export function CodeBlock({ children, label }: { children: string; label?: string }) {
  const [copied, copy] = useCopy();
  return (
    <div className="group relative overflow-hidden rounded-lg border border-line bg-code">
      {label && <div className="border-b border-line px-3 py-1.5 font-mono text-[11px] text-muted">{label}</div>}
      <pre className="overflow-x-auto px-4 py-3 font-mono text-[13px] leading-relaxed"><code>{children}</code></pre>
      <button
        onClick={() => copy(children)}
        aria-label="Copy"
        className="absolute top-2 right-2 rounded-md p-1.5 text-muted opacity-0 transition group-hover:opacity-100 hover:bg-card hover:text-fg focus:opacity-100"
      >
        {copied ? <Check className="size-3.5 text-accent" /> : <Copy className="size-3.5" />}
      </button>
    </div>
  );
}

export function Spinner() {
  const { t } = useI18n();
  return (
    <div className="flex items-center gap-2 py-10 text-sm text-muted">
      <Loader2 className="size-4 animate-spin" /> {t('common.loading')}
    </div>
  );
}

export function ErrorText({ children }: { children: ReactNode }) {
  if (!children) return null;
  return <p className="rounded-lg bg-danger-soft px-3 py-2 text-[13px] text-danger">{children}</p>;
}

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cx('h-10 w-full rounded-lg border border-line-strong bg-bg px-3 text-sm text-fg outline-none transition',
        'placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/20', props.className)}
    />
  );
}

/** A small dialog to confirm something that cannot be undone. */
export function Confirm({ open, title, body, confirmLabel, onConfirm, onClose, busy, children }: {
  open: boolean; title: string; body: ReactNode; confirmLabel: string; onConfirm: () => void; onClose: () => void;
  busy?: boolean; children?: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  const { t } = useI18n();
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      className="m-auto w-[min(440px,calc(100vw-32px))] rounded-xl border border-line bg-card p-0 text-fg shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-[2px]"
    >
      <div className="p-5">
        <h3 className="text-base font-semibold">{title}</h3>
        <div className="mt-2 text-sm text-muted">{body}</div>
        {children && <div className="mt-4">{children}</div>}
      </div>
      <div className="flex justify-end gap-2 border-t border-line bg-subtle px-5 py-3">
        <Button variant="ghost" onClick={onClose}>{t('server.cancel')}</Button>
        <Button variant="danger" busy={busy} onClick={onConfirm}>{confirmLabel}</Button>
      </div>
    </dialog>
  );
}

export function Avatar({ name, image, size = 28 }: { name: string; image?: string | null; size?: number }) {
  if (image) return <img src={image} alt="" width={size} height={size} className="rounded-full" referrerPolicy="no-referrer" />;
  return (
    <span
      style={{ width: size, height: size }}
      className="inline-flex items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-accent uppercase"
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
