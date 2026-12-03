/** The few pages of the hosted relay: plain HTML in English and Japanese. */

export type Lang = 'en' | 'ja';

export function langOf(acceptLanguage: string | undefined): Lang {
  return /^\s*ja\b/i.test(acceptLanguage ?? '') ? 'ja' : 'en';
}

export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
}

const STYLE = `
:root{color-scheme:light dark;--fg:#1f2328;--muted:#656d76;--line:#d0d7de;--bg:#fff;--accent:#1a7f37;--bad:#cf222e}
@media (prefers-color-scheme:dark){:root{--fg:#e6edf3;--muted:#9198a1;--line:#30363d;--bg:#0d1117;--accent:#3fb950;--bad:#f85149}}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:15px/1.6 -apple-system,"Segoe UI","Hiragino Sans","Noto Sans JP",sans-serif}
main{max-width:560px;margin:48px auto;padding:0 16px}h1{font-size:22px;margin:0 0 16px}p.muted,.muted{color:var(--muted);font-size:13px}
.card{border:1px solid var(--line);border-radius:8px;padding:16px;margin:16px 0}
button,.button{display:inline-block;font:inherit;padding:8px 14px;border-radius:6px;border:1px solid var(--line);background:transparent;color:var(--fg);cursor:pointer;text-decoration:none}
button.primary{background:var(--accent);border-color:var(--accent);color:#fff}button.danger{color:var(--bad)}
input{font:inherit;padding:8px;border:1px solid var(--line);border-radius:6px;background:transparent;color:var(--fg);width:100%;margin:6px 0 10px}
code{font-size:13px;background:rgba(127,127,127,.15);padding:2px 5px;border-radius:4px;word-break:break-all}
table{width:100%;border-collapse:collapse;font-size:14px}td,th{text-align:left;padding:6px 4px;border-bottom:1px solid var(--line)}
.ok{color:var(--accent)}.bad{color:var(--bad)}header{display:flex;justify-content:space-between;align-items:center;margin-bottom:24px}
header a{color:var(--muted);font-size:13px}`;

export function page(lang: Lang, title: string, body: string): string {
  return `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} · CraftMCP</title><style>${STYLE}</style></head><body><main>
<header><strong>CraftMCP</strong><a href="/account">${lang === 'ja' ? 'アカウント' : 'Account'}</a></header>
${body}</main></body></html>`;
}

const T = {
  en: {
    loginTitle: 'Sign in',
    loginLead: 'Sign in to connect your Minecraft servers and AI assistants.',
    discord: 'Continue with Discord',
    email: 'Email',
    sendCode: 'Send a sign-in code',
    code: 'Code from the email',
    signIn: 'Sign in',
    codeSent: 'We sent a 6-digit code to your email.',
    consentTitle: 'Allow access?',
    consentLead: 'wants to use your Minecraft servers through CraftMCP: read their status, logs and config files, and do what each server allows.',
    allow: 'Allow',
    deny: 'Deny',
    pairTitle: 'Connect a server',
    pairLead: 'Connect this Minecraft server to your account?',
    pairConfirm: 'Connect',
    pairDone: 'Connected. The server can now be used by your AI assistants.',
    pairUnknown: 'This code is unknown or expired. Run /craftmcp pair on the server again.',
    accountTitle: 'Your servers',
    none: 'No servers yet. Run /craftmcp pair on a server to connect it.',
    online: 'connected',
    offline: 'offline',
    remove: 'Remove',
    signOut: 'Sign out',
    mcpUrl: 'Add this MCP server to your AI client:',
    home: 'Let AI assistants set up and manage your Minecraft servers.',
  },
  ja: {
    loginTitle: 'サインイン',
    loginLead: 'Minecraft サーバーと AI アシスタントをつなぐために、サインインしてください。',
    discord: 'Discord で続ける',
    email: 'メールアドレス',
    sendCode: 'サインインコードを送る',
    code: 'メールに届いたコード',
    signIn: 'サインイン',
    codeSent: '6 桁のコードをメールで送りました。',
    consentTitle: 'アクセスを許可しますか？',
    consentLead: 'が CraftMCP を通じて、あなたの Minecraft サーバーを使おうとしています（状態・ログ・設定ファイルの確認と、各サーバーで許可された操作）。',
    allow: '許可する',
    deny: '拒否する',
    pairTitle: 'サーバーをつなぐ',
    pairLead: 'この Minecraft サーバーを、あなたのアカウントにつなぎますか？',
    pairConfirm: 'つなぐ',
    pairDone: 'つなぎました。AI アシスタントから、このサーバーを使えるようになりました。',
    pairUnknown: 'このコードは見つからないか、期限が切れています。サーバーで /craftmcp pair をもう一度実行してください。',
    accountTitle: 'あなたのサーバー',
    none: 'まだサーバーがありません。サーバーで /craftmcp pair を実行すると、つなげます。',
    online: '接続中',
    offline: 'オフライン',
    remove: '解除',
    signOut: 'サインアウト',
    mcpUrl: 'AI クライアントに、この MCP サーバーを追加してください:',
    home: 'AI に話しかけるだけで、Minecraft サーバーの構築と管理を任せられます。',
  },
} as const;

export const t = (lang: Lang) => T[lang];

export function loginPage(lang: Lang, discord: boolean): string {
  const s = t(lang);
  return page(lang, s.loginTitle, `<h1>${s.loginTitle}</h1><p>${s.loginLead}</p>
${discord ? `<div class="card"><button class="primary" id="discord">${s.discord}</button></div>` : ''}
<div class="card"><form id="email-form"><label>${s.email}<input type="email" name="email" required autocomplete="email"></label>
<button type="submit">${s.sendCode}</button></form>
<form id="code-form" hidden><p class="muted">${s.codeSent}</p><label>${s.code}<input name="otp" inputmode="numeric" pattern="[0-9]{6}" required autocomplete="one-time-code"></label>
<button class="primary" type="submit">${s.signIn}</button></form><p class="bad" id="error"></p></div>
<script>
const q = new URLSearchParams(location.search);
const next = q.has('client_id') ? '/api/auth/oauth2/authorize' + location.search : (q.get('next') || '/account');
const safeNext = next.startsWith('/') && !next.startsWith('//') ? next : '/account';
const post = (path, body) => fetch('/api/auth' + path, {method: 'POST', headers: {'content-type': 'application/json'}, body: JSON.stringify(body), credentials: 'same-origin'})
  .then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error(j.message || r.statusText); return j; });
const fail = (e) => { document.getElementById('error').textContent = e.message; };
const d = document.getElementById('discord');
if (d) d.onclick = () => post('/sign-in/social', {provider: 'discord', callbackURL: safeNext}).then((j) => { location.href = j.url; }).catch(fail);
let email = '';
document.getElementById('email-form').onsubmit = (e) => { e.preventDefault(); email = e.target.email.value;
  post('/email-otp/send-verification-otp', {email, type: 'sign-in'}).then(() => { e.target.hidden = true; document.getElementById('code-form').hidden = false; }).catch(fail); };
document.getElementById('code-form').onsubmit = (e) => { e.preventDefault();
  post('/sign-in/email-otp', {email, otp: e.target.otp.value}).then(() => { location.href = safeNext; }).catch(fail); };
</script>`);
}

export function consentPage(lang: Lang, clientName: string): string {
  const s = t(lang);
  return page(lang, s.consentTitle, `<h1>${s.consentTitle}</h1><div class="card"><p><strong>${esc(clientName)}</strong> ${s.consentLead}</p>
<button class="primary" id="allow">${s.allow}</button> <button id="deny">${s.deny}</button><p class="bad" id="error"></p></div>
<script>
const answer = (accept) => fetch('/api/auth/oauth2/consent', {method: 'POST', headers: {'content-type': 'application/json'}, credentials: 'same-origin',
  body: JSON.stringify({accept, oauth_query: location.search.slice(1)})})
  .then(async (r) => { const j = await r.json().catch(() => ({})); const to = j.url || j.redirect_uri || j.redirectURI; if (!r.ok || !to) throw new Error(j.message || r.statusText); location.href = to; })
  .catch((e) => { document.getElementById('error').textContent = e.message; });
document.getElementById('allow').onclick = () => answer(true);
document.getElementById('deny').onclick = () => answer(false);
</script>`);
}

export function pairPage(lang: Lang, code: string, server: { name: string; version: string } | null, done: boolean): string {
  const s = t(lang);
  if (done) return page(lang, s.pairTitle, `<h1>${s.pairTitle}</h1><div class="card ok">${s.pairDone}</div><a class="button" href="/account">${s.accountTitle}</a>`);
  if (!server) return page(lang, s.pairTitle, `<h1>${s.pairTitle}</h1><div class="card bad">${s.pairUnknown}</div>`);
  return page(lang, s.pairTitle, `<h1>${s.pairTitle}</h1><div class="card"><p>${s.pairLead}</p>
<p><strong>${esc(server.name)}</strong><br><span class="muted">${esc(server.version)}</span></p>
<form method="post" action="/pair"><input type="hidden" name="code" value="${esc(code)}"><button class="primary" type="submit">${s.pairConfirm}</button></form></div>`);
}

export function accountPage(lang: Lang, email: string, mcpUrl: string,
                            servers: { id: string; name: string; version: string; online: boolean }[]): string {
  const s = t(lang);
  const rows = servers.map((sv) => `<tr><td><strong>${esc(sv.name)}</strong><br><span class="muted">${esc(sv.version)}</span></td>
<td class="${sv.online ? 'ok' : 'muted'}">${sv.online ? s.online : s.offline}</td>
<td><form method="post" action="/account/servers/${esc(sv.id)}/remove"><button class="danger" type="submit">${s.remove}</button></form></td></tr>`).join('');
  return page(lang, s.accountTitle, `<h1>${s.accountTitle}</h1><p class="muted">${esc(email)}</p>
<div class="card">${servers.length ? `<table>${rows}</table>` : `<p>${s.none}</p>`}</div>
<div class="card"><p>${s.mcpUrl}</p><code>${esc(mcpUrl)}</code></div>
<button id="out">${s.signOut}</button>
<script>document.getElementById('out').onclick = () => fetch('/api/auth/sign-out', {method: 'POST', headers: {'content-type': 'application/json'}, body: '{}', credentials: 'same-origin'}).then(() => { location.href = '/'; });</script>`);
}

export function homePage(lang: Lang, mcpUrl: string): string {
  const s = t(lang);
  return page(lang, 'CraftMCP', `<h1>CraftMCP</h1><p>${s.home}</p><div class="card"><p>${s.mcpUrl}</p><code>${esc(mcpUrl)}</code></div>
<a class="button" href="/login">${s.loginTitle}</a> <a class="button" href="https://github.com/AxAce67/CraftMCP">GitHub</a>`);
}
