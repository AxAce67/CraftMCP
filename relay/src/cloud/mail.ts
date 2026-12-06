/**
 * Every email CraftMCP sends: the words in both languages, and one plain HTML layout (with a text version) for all of
 * them. The HTML sticks to tables and inline styles, as email apps ignore most CSS.
 */
export type Lang = 'ja' | 'en';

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

const EXPIRES = { ja: 'コードの有効期限は 10 分です。', en: 'The code expires in 10 minutes.' };

/** The messages, each in both languages. */
export const mails = {
  signIn: (lang: Lang, url: string, email: string, code: string) => render(lang === 'ja' ? {
    subject: `${code} は CraftMCP のサインインコードです`,
    preview: 'サインイン画面にこのコードを入力してください。',
    heading: 'サインインコード',
    paragraphs: [`${email} で CraftMCP にサインインするためのコードです。サインイン画面に入力してください。はじめての場合は、このままアカウントが作られます。`],
    code,
    note: `${EXPIRES.ja}心当たりがなければ、このメールは無視してください。コードを入力しない限り、だれもサインインできません。`,
  } : {
    subject: `${code} is your CraftMCP sign-in code`,
    preview: 'Enter this code on the sign-in page.',
    heading: 'Your sign-in code',
    paragraphs: [`Enter this code on the sign-in page to sign in to CraftMCP as ${email}. If you are new, your account is created when you do.`],
    code,
    note: `${EXPIRES.en} If you did not try to sign in, you can ignore this email. No one can sign in without the code.`,
  }, url, lang),

  confirmChange: (lang: Lang, url: string, email: string, code: string) => render(lang === 'ja' ? {
    subject: `${code} は CraftMCP のメールアドレス変更の確認コードです`,
    preview: 'メールアドレスを変えるには、このコードを入力してください。',
    heading: 'メールアドレスの変更',
    paragraphs: [`CraftMCP アカウント（${email}）のメールアドレスを変えようとしています。続けるには、このコードを入力してください。`],
    code,
    note: `${EXPIRES.ja}心当たりがなければ、このメールは無視してください。コードを入力しない限り、メールアドレスは変わりません。`,
  } : {
    subject: `${code} is your code to change your CraftMCP email`,
    preview: 'Enter this code to change your email address.',
    heading: 'Change your email address',
    paragraphs: [`Someone signed in to your CraftMCP account (${email}) is changing its email address. Enter this code to continue.`],
    code,
    note: `${EXPIRES.en} If this was not you, ignore this email. The address does not change without the code.`,
  }, url, lang),

  confirmNewAddress: (lang: Lang, url: string, email: string, code: string) => render(lang === 'ja' ? {
    subject: `${code} は CraftMCP の新しいメールアドレスの確認コードです`,
    preview: 'このアドレスを使うには、このコードを入力してください。',
    heading: '新しいメールアドレスの確認',
    paragraphs: [`このアドレス（${email}）を CraftMCP アカウントのメールアドレスにするためのコードです。設定の画面に入力してください。`],
    code,
    note: `${EXPIRES.ja}心当たりがなければ、このメールは無視してください。コードを入力しない限り、このアドレスは使われません。`,
  } : {
    subject: `${code} is your code to confirm your new CraftMCP email`,
    preview: 'Enter this code to use this address.',
    heading: 'Confirm your new email address',
    paragraphs: [`Enter this code in the settings to make ${email} the email address of your CraftMCP account.`],
    code,
    note: `${EXPIRES.en} If this was not you, ignore this email. This address is not used without the code.`,
  }, url, lang),

  emailChanged: (lang: Lang, url: string, before: string, after: string) => render(lang === 'ja' ? {
    subject: 'CraftMCP のメールアドレスが変わりました',
    preview: `新しいアドレスは ${after} です。`,
    heading: 'メールアドレスが変わりました',
    paragraphs: ['CraftMCP アカウントのメールアドレスが変わりました。これからのサインインのコードと通知は、新しいアドレスに届きます。'],
    details: [['前のアドレス', before], ['新しいアドレス', after]],
    button: { label: '設定を開く', path: '/dashboard/settings' },
    note: '心当たりがなければ、パスキーや Discord などほかの方法でサインインして、すぐに設定を確かめてください。このメールは前のアドレスに送っています。',
  } : {
    subject: 'Your CraftMCP email address was changed',
    preview: `The new address is ${after}.`,
    heading: 'Your email address was changed',
    paragraphs: ['The email address of your CraftMCP account was changed. Sign-in codes and notifications now go to the new address.'],
    details: [['Before', before], ['Now', after]],
    button: { label: 'Open settings', path: '/dashboard/settings' },
    note: 'If this was not you, sign in another way (a passkey, Discord, …) and check your settings right away. This email went to your old address.',
  }, url, lang),

  /** Approval and server notifications (the words come from notify.ts). */
  notification: (lang: Lang, url: string, n: { title: string; body: string; details?: [string, string][]; button: { label: string; path: string } }) =>
    render({
      subject: `${n.title} | CraftMCP`,
      preview: n.body,
      heading: n.title,
      paragraphs: [n.body],
      details: n.details,
      button: n.button,
      note: lang === 'ja'
        ? 'CraftMCP の通知の設定でオンにしているので、このメールが届きました。止めるには、ダッシュボードの「設定」→「通知」でオフにしてください。'
        : 'You get this email because it is turned on in your CraftMCP notification settings. To stop it, turn it off in Settings → Notifications on the dashboard.',
    }, url, lang),
};
