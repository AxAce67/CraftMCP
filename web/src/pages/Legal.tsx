import { Link } from 'react-router';
import { useI18n } from '../i18n';
import { GITHUB } from '../components/layout';
import { cx } from '../components/ui';

/** A section: a heading, then paragraphs; a paragraph that is an array is a bulleted list. */
type Section = { title: string; body: (string | string[])[] };
type Doc = { title: string; lead: string; sections: Section[] };

const UPDATED = '2026-12-06';
const ISSUES = `${GITHUB}/issues`;

const terms: Record<'ja' | 'en', Doc> = {
  ja: {
    title: '利用規約',
    lead: 'この規約は、AxAce67（以下「運営者」）が craftmcp.aki.sh で提供する CraftMCP（以下「本サービス」）の利用条件を定めるものです。本サービスを利用した時点で、この規約に同意したものとします。',
    sections: [
      { title: 'アカウント', body: [
        'メールアドレスに届く確認コード、または Discord でサインインして利用します。',
        'アカウントの管理は利用者の責任で行ってください。第三者に使われたことで生じた結果について、運営者は責任を負いません。',
      ] },
      { title: '料金とプレビュー期間', body: [
        '本サービスは現在、無料のプレビューとして提供しています。',
        '機能や提供条件は予告なく変わることがあります。有料にする場合は、事前にサイトでお知らせし、同意なく料金を請求することはありません。',
      ] },
      { title: '利用者の責任', body: [
        '本サービスにつなぐ Minecraft サーバーは、利用者が管理する権限を持つものに限ります。',
        'AI に何を許可するか（権限の段階）は、利用者がサーバーの設定ファイルで決めます。許可した操作の結果は利用者の責任となります。',
        '本サービスは設定ファイルを書き換える前にバックアップを取りますが、ワールドを含むサーバー全体のバックアップは、利用者自身でも取ってください。',
      ] },
      { title: '禁止事項', body: [[
        '法令や公序良俗に反する使い方',
        '権限のない他人のサーバーを本サービスにつなぐこと',
        '本サービスやそのサーバーへの不正アクセス、攻撃、過度な負荷をかける行為',
        '他人になりすます行為',
        'その他、運営者が本サービスの運営を妨げると判断する行為',
      ]] },
      { title: 'AI クライアント', body: [
        'Claude、ChatGPT などの AI クライアントは第三者のサービスです。それらの利用には、各提供者の規約とプライバシーポリシーが適用されます。',
        'AI が返す内容や、AI が行った操作の正しさを、運営者は保証しません。',
      ] },
      { title: '利用の停止とアカウントの削除', body: [
        '利用者が規約に違反した場合、運営者は事前の通知なく利用を停止し、アカウントを削除することがあります。',
        '利用者は、ダッシュボードの「設定」からいつでもアカウントを削除できます。',
      ] },
      { title: 'サービスの変更・中断・終了', body: [
        '保守、障害、その他の理由により、本サービスを中断・変更・終了することがあります。終了する場合は、できる限り事前にサイトでお知らせします。',
      ] },
      { title: '免責', body: [
        '本サービスは現状のまま提供されます。特定の目的への適合性、継続性、不具合がないことを保証しません。',
        '本サービスの利用によって生じた損害（データの損失、サーバーの停止、AI の操作によるものを含みます）について、運営者は、運営者の故意または重大な過失による場合を除き、責任を負いません。',
      ] },
      { title: 'オープンソースとの関係', body: [
        'CraftMCP のソースコードは MIT ライセンスで公開しています。この規約は、運営者が提供する craftmcp.aki.sh の利用に適用され、利用者が自分で立てた CraftMCP には適用されません。',
      ] },
      { title: '規約の変更', body: [
        '運営者は、この規約を変更することがあります。変更後の規約はこのページに掲載した時点で効力を持ち、その後に本サービスを利用した場合は、変更に同意したものとします。重要な変更は、サイトでお知らせします。',
      ] },
      { title: '準拠法と管轄', body: [
        'この規約は日本法に従って解釈されます。本サービスに関して紛争が生じた場合は、運営者の住所地を管轄する地方裁判所を第一審の専属的合意管轄裁判所とします。',
      ] },
      { title: 'お問い合わせ', body: ['GITHUB_ISSUES'] },
    ],
  },
  en: {
    title: 'Terms of Service',
    lead: 'These terms govern your use of CraftMCP (the "service"), provided at craftmcp.aki.sh by AxAce67 (the "operator"). By using the service you agree to these terms.',
    sections: [
      { title: 'Your account', body: [
        'You sign in with a code sent to your email address, or with Discord.',
        'You are responsible for your account. The operator is not responsible for what happens when someone else uses it.',
      ] },
      { title: 'Price and preview', body: [
        'The service is currently offered free of charge as a preview.',
        'Features and terms of the service may change without notice. If the service ever becomes paid, this will be announced on the site in advance, and you will never be charged without agreeing to it.',
      ] },
      { title: 'Your responsibilities', body: [
        'Only connect Minecraft servers that you are allowed to manage.',
        'You decide what the AI may do (the permission levels) in the server’s config file, and you are responsible for the actions you allow.',
        'The service backs up config files before changing them, but you should keep your own backups of the whole server, including worlds.',
      ] },
      { title: 'What you must not do', body: [[
        'Use the service against the law',
        'Connect servers you are not allowed to manage',
        'Attack the service, access it without permission or put excessive load on it',
        'Pretend to be someone else',
        'Anything else that the operator finds disrupts the service',
      ]] },
      { title: 'AI clients', body: [
        'AI clients such as Claude and ChatGPT are third-party services, covered by their own terms and privacy policies.',
        'The operator does not guarantee that what an AI says or does is correct.',
      ] },
      { title: 'Suspension and deletion', body: [
        'If you break these terms, the operator may suspend your use and delete your account without notice.',
        'You can delete your account at any time under Settings in the dashboard.',
      ] },
      { title: 'Changes, interruptions and shutdown', body: [
        'The service may be interrupted, changed or shut down for maintenance, failures or other reasons. A shutdown will be announced on the site in advance where possible.',
      ] },
      { title: 'Disclaimer', body: [
        'The service is provided as is, without any warranty of fitness for a purpose, availability or freedom from defects.',
        'Except in cases of intent or gross negligence, the operator is not liable for damage caused by using the service, including lost data, server downtime or actions taken by an AI.',
      ] },
      { title: 'Open source', body: [
        'CraftMCP is open source under the MIT License. These terms apply to the service the operator runs at craftmcp.aki.sh, not to copies of CraftMCP that you run yourself.',
      ] },
      { title: 'Changes to these terms', body: [
        'The operator may change these terms. Changes take effect when posted on this page, and using the service afterwards means you accept them. Important changes will be announced on the site.',
      ] },
      { title: 'Governing law', body: [
        'These terms are governed by the laws of Japan. The district court with jurisdiction over the operator’s place of residence has exclusive jurisdiction in the first instance.',
      ] },
      { title: 'Contact', body: ['GITHUB_ISSUES'] },
    ],
  },
};

const privacy: Record<'ja' | 'en', Doc> = {
  ja: {
    title: 'プライバシーポリシー',
    lead: 'CraftMCP（craftmcp.aki.sh、以下「本サービス」）で、運営者の AxAce67 がどんな情報を、何のために、どれだけの期間保存するかを説明します。',
    sections: [
      { title: '保存する情報', body: [[
        'アカウント：メールアドレス、登録日時。Discord でサインインした場合は、Discord のユーザー ID、表示名、アバター画像、メールアドレス',
        'サインイン状態：セッション用の Cookie、サインイン時の IP アドレスとブラウザの種類（User-Agent）',
        'つないだサーバー：名前、サーバーソフトとそのバージョン、最後に接続した日時、提供しているツールの一覧、接続用トークン（ハッシュ化して保存）',
        'AI アプリ：登録された AI クライアントの名前とアクセスの許可、アクセス用トークン',
        '操作の記録：いつ、どのサーバーで、どのツールが、どの AI から呼ばれたか、成功したか、かかった時間',
      ]] },
      { title: '保存しない情報', body: [
        'AI とサーバーの間でやりとりされる中身（ログの本文、設定ファイルの内容、コマンドの結果など）は、本サービスを通過するだけで、保存も記録もしません。',
        'パスワードは使いません。サインインには、メールに届く一度きりのコードか Discord を使います。',
      ] },
      { title: '使う目的', body: [[
        '本サービスを提供し、サインインした本人を確かめるため',
        'ダッシュボードに、サーバーや操作の記録を表示するため',
        '不正な利用を防ぎ、障害に対応するため',
        '重要なお知らせ（規約の変更、サービスの終了など）を送るため',
      ]] },
      { title: '保存する期間', body: [
        '操作の記録は 90 日たつと自動で削除します。',
        'アカウントを削除すると、そのアカウントに結びつくサーバー、AI アプリ、操作の記録を削除します。運用上のログやバックアップには、一定期間残ることがあります。',
      ] },
      { title: '第三者への提供', body: [
        '法令に基づく場合を除き、本人の同意なく第三者に提供することはありません。',
        '本サービスはサーバー事業者のサーバー上で動いています。Discord でサインインした場合は、Discord から上記の情報を受け取ります。確認コードのメールは、運営者が管理するメールサーバーから送ります。',
        'AI クライアントにどんな情報が渡るかは、利用者がサーバーで許可した内容によって決まります。AI クライアントに渡った情報は、その提供者のプライバシーポリシーに従って扱われます。',
      ] },
      { title: 'Cookie など', body: [
        'サインイン状態を保つための Cookie と、表示言語を覚えるためのブラウザ内の保存領域だけを使います。広告や、アクセス解析のためのツールは使いません。',
      ] },
      { title: '安全のための取り組み', body: [
        '通信はすべて HTTPS で暗号化します。接続用トークンはハッシュ化して保存し、データベースへの管理用のアクセスは限られた経路からだけ許可しています。サーバー側のプラグインは、パスワードやトークンなどの秘密の値を AI に渡す前に伏せます。',
      ] },
      { title: '確認・削除の請求', body: [
        '保存している情報の多くは、ダッシュボードで確認・削除できます。それ以外の開示、訂正、削除などの請求は、下記の窓口からご連絡ください。',
      ] },
      { title: 'このポリシーの変更', body: [
        '内容を変更する場合は、このページに掲載します。重要な変更は、サイトでお知らせします。',
      ] },
      { title: 'お問い合わせ', body: ['GITHUB_ISSUES'] },
    ],
  },
  en: {
    title: 'Privacy Policy',
    lead: 'This page explains what information the operator, AxAce67, keeps when you use CraftMCP (craftmcp.aki.sh, the "service"), why, and for how long.',
    sections: [
      { title: 'What we keep', body: [[
        'Account: your email address and when you signed up. If you sign in with Discord: your Discord user ID, display name, avatar and email address',
        'Sessions: a session cookie, and the IP address and browser (user agent) you signed in from',
        'Connected servers: name, server software and version, when it was last connected, the list of tools it offers, and its connection token (stored hashed)',
        'AI apps: the name of each AI client you allowed, the grant, and its access tokens',
        'Activity: when, on which server, which tool was called by which AI, whether it worked and how long it took',
      ]] },
      { title: 'What we do not keep', body: [
        'What passes between the AI and your server (log lines, config file contents, command output and so on) goes through the service but is never stored or logged.',
        'There are no passwords. You sign in with a one-time code sent by email, or with Discord.',
      ] },
      { title: 'Why', body: [[
        'To provide the service and check that you are who signs in',
        'To show your servers and activity in the dashboard',
        'To prevent abuse and deal with failures',
        'To tell you about important changes, such as new terms or the service shutting down',
      ]] },
      { title: 'How long', body: [
        'Activity is deleted automatically after 90 days.',
        'When you delete your account, its servers, AI apps and activity are deleted. Copies may remain in operational logs and backups for a limited time.',
      ] },
      { title: 'Sharing', body: [
        'We do not give your information to anyone else without your consent, unless the law requires it.',
        'The service runs on servers rented from a hosting provider. If you sign in with Discord, we receive the information above from Discord. Sign-in emails are sent from a mail server the operator runs.',
        'What reaches your AI client depends on what you allow on your server. Information that reaches an AI client is handled under that provider’s privacy policy.',
      ] },
      { title: 'Cookies', body: [
        'We only use a cookie that keeps you signed in, and your browser’s storage to remember your language. There are no ads and no analytics tools.',
      ] },
      { title: 'Security', body: [
        'All traffic is encrypted with HTTPS. Connection tokens are stored hashed, and administrative access to the database is only allowed over restricted paths. The plugin hides secret values, such as passwords and tokens, before anything reaches the AI.',
      ] },
      { title: 'Your requests', body: [
        'You can see and delete most of this information in the dashboard. For anything else, such as access, correction or deletion requests, contact us as below.',
      ] },
      { title: 'Changes to this policy', body: [
        'Changes will be posted on this page, and important changes announced on the site.',
      ] },
      { title: 'Contact', body: ['GITHUB_ISSUES'] },
    ],
  },
};

function LegalPage({ docs, other }: { docs: Record<'ja' | 'en', Doc>; other: { to: string; label: string } }) {
  const { lang } = useI18n();
  const doc = docs[lang];
  const ja = lang === 'ja';
  return (
    <div className="mx-auto grid max-w-[1120px] gap-12 px-5 py-16 sm:px-8 lg:grid-cols-[200px_1fr]">
      <aside className="hidden lg:block">
        <nav className="sticky top-24 space-y-1 text-[13px]">
          {[{ to: '/terms', label: terms[lang].title }, { to: '/privacy', label: privacy[lang].title }].map((l) => (
            <Link key={l.to} to={l.to} className={cx('block border-l py-1 pl-3', l.to === other.to ? 'border-line text-muted hover:text-fg' : 'border-fg text-fg')}>{l.label}</Link>
          ))}
        </nav>
      </aside>
      <article className="max-w-[720px] min-w-0">
        <h1 className="text-[32px] leading-tight font-semibold tracking-[-0.02em]">{doc.title}</h1>
        <p className="mt-2 text-[13px] text-muted">{ja ? `最終更新日：${UPDATED}` : `Last updated: ${UPDATED}`}</p>
        <p className="mt-6 text-[15px] leading-relaxed">{doc.lead}</p>
        <ol className="mt-10 space-y-9">
          {doc.sections.map((s, i) => (
            <li key={s.title}>
              <h2 className="text-[16px] font-semibold"><span className="mr-2 text-muted">{i + 1}.</span>{s.title}</h2>
              <div className="mt-2.5 space-y-2.5 text-[14px] leading-relaxed text-fg/85">
                {s.body.map((p, k) => Array.isArray(p) ? (
                  <ul key={k} className="list-disc space-y-1.5 pl-5 marker:text-muted">{p.map((x) => <li key={x}>{x}</li>)}</ul>
                ) : p === 'GITHUB_ISSUES' ? (
                  <p key={k}>
                    {ja ? '本サービスに関するお問い合わせは、' : 'Contact the operator through '}
                    <a href={ISSUES} className="text-accent hover:underline">GitHub Issues</a>
                    {ja ? ' で受け付けています。個人情報を含む内容は、公開されないよう Issue に書かずに、連絡を希望する旨だけお知らせください。' : '. Do not put personal information in a public issue; just say that you would like to be contacted.'}
                  </p>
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
  const { lang } = useI18n();
  return <LegalPage docs={terms} other={{ to: '/privacy', label: privacy[lang].title }} />;
}

export function Privacy() {
  const { lang } = useI18n();
  return <LegalPage docs={privacy} other={{ to: '/terms', label: terms[lang].title }} />;
}
