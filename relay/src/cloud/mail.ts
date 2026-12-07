/**
 * Every email CraftMCP sends: the words in every language (mail-words.ts), and one plain HTML layout (with a text version) for all of
 * them. The HTML sticks to tables and inline styles, as email apps ignore most CSS.
 */
import type { Lang } from './lang.js';
import { WORDS } from './mail-words.js';

export interface Mail {
  subject: string;
  text: string;
  html: string;
}

interface Content {
  subject: string;
  /** Shown after the subject in the inbox list. */
  preview: string;
  heading: string;
  paragraphs: string[];
  code?: string;
  /** Label and value pairs shown in a box (email addresses, server names). */
  details?: [string, string][];
  button?: { label: string; path: string };
  /** Small print under a line: why this email came, what to do if it was not you. */
  note: string;
}

const INK = '#141414';
const MUTED = '#5c5c5c';
const FAINT = '#8a8a8a';
const LINE = '#e5e5e5';
const FONT = `-apple-system,BlinkMacSystemFont,'Segoe UI','Hiragino Sans','Hiragino Kaku Gothic ProN','Noto Sans JP',Meiryo,sans-serif`;
const MONO = `ui-monospace,SFMono-Regular,Menlo,Consolas,monospace`;

function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

function render(c: Content, publicUrl: string, lang: Lang): Mail {
  const host = new URL(publicUrl).host;
  const p = (s: string) => `<p style="margin:0 0 16px;font-size:15px;line-height:1.7;color:${INK}">${esc(s)}</p>`;
  const html = `<!DOCTYPE html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>${esc(c.subject)}</title></head>
<body style="margin:0;padding:0;background:#f5f5f5">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(c.preview)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f5"><tr><td align="center" style="padding:40px 16px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border:1px solid ${LINE};border-radius:8px;font-family:${FONT}">
<tr><td style="padding:28px 32px 0">
<a href="${publicUrl}" style="text-decoration:none"><img src="${publicUrl}/brand/logo-mail.png" width="130" height="24" alt="CraftMCP" style="display:block;border:0"></a>
</td></tr>
<tr><td style="padding:28px 32px 8px">
<h1 style="margin:0 0 16px;font-size:20px;line-height:1.4;font-weight:600;color:${INK}">${esc(c.heading)}</h1>
${c.paragraphs.map(p).join('\n')}
${c.code ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:8px 0 24px"><tr><td style="padding:14px 22px;background:#f5f5f5;border:1px solid ${LINE};border-radius:6px;font-family:${MONO};font-size:30px;line-height:1;font-weight:600;letter-spacing:6px;color:${INK}">${esc(c.code)}</td></tr></table>` : ''}
${c.details ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:4px 0 24px;border:1px solid ${LINE};border-radius:6px">${c.details.map(([k, v], i) =>
    `<tr><td style="padding:10px 14px;${i ? `border-top:1px solid ${LINE};` : ''}font-size:13px;color:${MUTED};white-space:nowrap;width:1%">${esc(k)}</td><td style="padding:10px 14px;${i ? `border-top:1px solid ${LINE};` : ''}font-size:14px;color:${INK};word-break:break-all">${esc(v)}</td></tr>`).join('')}</table>` : ''}
${c.button ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:4px 0 24px"><tr><td style="background:${INK};border-radius:6px"><a href="${publicUrl}${c.button.path}" style="display:inline-block;padding:11px 20px;font-size:14px;font-weight:600;color:#ffffff;text-decoration:none">${esc(c.button.label)}</a></td></tr></table>` : ''}
</td></tr>
<tr><td style="padding:0 32px 28px"><p style="margin:0;padding-top:20px;border-top:1px solid ${LINE};font-size:13px;line-height:1.7;color:${MUTED}">${esc(c.note)}</p></td></tr>
</table>
<p style="margin:20px 0 0;font-family:${FONT};font-size:12px;color:${FAINT}"><a href="${publicUrl}" style="color:${FAINT};text-decoration:none">${esc(host)}</a></p>
</td></tr></table>
</body></html>
`;
  const text = [
    c.heading,
    '',
    ...c.paragraphs.flatMap((s) => [s, '']),
    ...(c.code ? [c.code, ''] : []),
    ...(c.details ? [...c.details.map(([k, v]) => `${k}: ${v}`), ''] : []),
    ...(c.button ? [`${c.button.label}: ${publicUrl}${c.button.path}`, ''] : []),
    '--',
    c.note,
    publicUrl,
    '',
  ].join('\n');
  return { subject: c.subject, text, html };
}

/** The words of one kind of code email. */
export interface CodeWords {
  subject: (code: string) => string;
  preview: string;
  heading: string;
  body: (email: string) => string;
  /** Includes how long the code lasts. */
  note: string;
}

export interface Words {
  signIn: CodeWords;
  confirmChange: CodeWords;
  confirmNewAddress: CodeWords;
  emailChanged: {
    subject: string;
    preview: (after: string) => string;
    heading: string;
    body: string;
    before: string;
    after: string;
    button: string;
    note: string;
  };
  /** Under every notification email. */
  notificationNote: string;
}

const code = (w: CodeWords, lang: Lang, url: string, email: string, c: string) =>
  render({ subject: w.subject(c), preview: w.preview, heading: w.heading, paragraphs: [w.body(email)], code: c, note: w.note }, url, lang);

/** The messages, in every language. */
export const mails = {
  signIn: (lang: Lang, url: string, email: string, c: string) => code(WORDS[lang].signIn, lang, url, email, c),
  confirmChange: (lang: Lang, url: string, email: string, c: string) => code(WORDS[lang].confirmChange, lang, url, email, c),
  confirmNewAddress: (lang: Lang, url: string, email: string, c: string) => code(WORDS[lang].confirmNewAddress, lang, url, email, c),

  emailChanged: (lang: Lang, url: string, before: string, after: string) => {
    const w = WORDS[lang].emailChanged;
    return render({
      subject: w.subject, preview: w.preview(after), heading: w.heading, paragraphs: [w.body],
      details: [[w.before, before], [w.after, after]], button: { label: w.button, path: '/dashboard/settings' }, note: w.note,
    }, url, lang);
  },

  /** Approval and server notifications (the words come from notify.ts). */
  notification: (lang: Lang, url: string, n: { title: string; body: string; details?: [string, string][]; button: { label: string; path: string } }) =>
    render({
      subject: `${n.title} | CraftMCP`, preview: n.body, heading: n.title, paragraphs: [n.body],
      details: n.details, button: n.button, note: WORDS[lang].notificationNote,
    }, url, lang),
};
