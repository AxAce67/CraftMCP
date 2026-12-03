import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type Lang = 'en' | 'ja';

const en = {
  'nav.docs': 'Docs',
  'nav.github': 'GitHub',
  'nav.signIn': 'Sign in',
  'nav.dashboard': 'Dashboard',
  'nav.language': '日本語',

  'home.badge': 'Preview · free while in preview',
  'home.title': 'Run your Minecraft server by talking to AI',
  'home.lead': 'CraftMCP lets AI assistants like Claude and ChatGPT look after your Paper server: tune config files, dig through logs, find out why it lags. Safely, and only as far as you allow.',
  'home.start': 'Get started',
  'home.how': 'How it works',
  'home.demo.label': 'Example',
  'home.demo.user': 'Players say it has been laggy since this morning. Can you find out why?',
  'home.demo.ai': 'TPS dropped to 14.2 around 09:40. The log shows the mob farm in world_nether loading 3,100 entities, and ClearLag skipping its run because of an error in its config. I can fix that config and back up the old one first. Shall I?',
  'home.steps.title': 'Ready in three steps',
  'home.steps.1.title': 'Add the plugin',
  'home.steps.1.body': 'Put CraftMCP into plugins/ on your Paper or Purpur server. No ports to open: the server connects out.',
  'home.steps.2.title': 'Pair the server',
  'home.steps.2.body': 'Run /craftmcp pair, open the link, and sign in with Discord or email.',
  'home.steps.3.title': 'Connect your AI',
  'home.steps.3.body': 'Add one URL to Claude, ChatGPT, Gemini, Cursor or any MCP client. It signs in by itself.',
  'home.features.title': 'What the AI can do',
  'home.features.lead': 'Each server tells CraftMCP what it offers. By default the AI can read and edit config files; commands need your permission.',
  'home.f.status.title': 'Check the server',
  'home.f.status.body': 'TPS, tick time, memory, worlds, plugins and players.',
  'home.f.logs.title': 'Read the logs',
  'home.f.logs.body': 'Errors and warnings with their stack traces, and search.',
  'home.f.files.title': 'Edit config files',
  'home.f.files.body': 'YAML, JSON and properties, checked before they are written.',
  'home.f.backup.title': 'Undo any change',
  'home.f.backup.body': 'Every file is backed up before it changes, and can be restored.',
  'home.f.commands.title': 'Run commands',
  'home.f.commands.body': 'Console commands with their output, when you allow it.',
  'home.f.servers.title': 'Many servers',
  'home.f.servers.body': 'Pair as many servers as you like and pick one per request.',
  'home.safety.title': 'You stay in charge',
  'home.safety.lead': 'The plugin on your server decides what is allowed, not the AI and not us.',
  'home.s.levels': 'Four levels: read, modify, command and dangerous. Only read and modify are on by default.',
  'home.s.approval': 'Dangerous commands such as op, stop or ban wait until someone clicks Approve in game.',
  'home.s.scope': 'Only config files. Never worlds, jars, files outside the server, or CraftMCP’s own settings.',
  'home.s.secrets': 'Passwords, tokens and webhooks are hidden from the AI and kept as they are when a file is saved.',
  'home.s.audit': 'Every action is logged on the server and shown in your dashboard.',
  'home.s.revoke': 'Remove a server or an AI app at any time, and it stops working at once.',
  'home.clients.title': 'Works with any MCP client',
  'home.faq.title': 'Questions',
  'home.faq.1.q': 'What does it cost?',
  'home.faq.1.a': 'Nothing while CraftMCP is in preview. The plugin and the relay are open source (MIT), and you can run the relay yourself.',
  'home.faq.2.q': 'What do you store?',
  'home.faq.2.a': 'Your email or Discord account, the names and versions of your servers, and which tool the AI used when (not file contents, command output or your conversations). The activity log is kept for 90 days.',
  'home.faq.3.q': 'Which servers are supported?',
  'home.faq.3.a': 'Paper and Purpur 1.20.6 to 26.x with Java 21 or newer. Velocity support is planned.',
  'home.faq.4.q': 'Can the AI break my server?',
  'home.faq.4.a': 'By default it can only read, and edit config files with a backup made first. Anything more you switch on yourself, and dangerous commands always need approval in game.',
  'home.cta.title': 'Try it on your server',
  'home.cta.body': 'Setup takes about five minutes.',

  'footer.tagline': 'AI for Minecraft servers, safely.',
  'footer.status': 'Status',
  'footer.source': 'Source code',

  'docs.title': 'Getting started',
  'docs.lead': 'Connect a Paper or Purpur server to CraftMCP and use it from your AI assistant.',
  'docs.req': 'You need Paper or Purpur 1.20.6 – 26.x and Java 21 or newer.',
  'docs.1.title': 'Install the plugin',
  'docs.1.body': 'Download CraftMCP from GitHub (or build it with ./gradlew build), put the jar into plugins/ and restart the server.',
  'docs.1.link': 'Downloads on GitHub',
  'docs.2.title': 'Pair the server',
  'docs.2.body': 'In the console or in game (as an operator), run:',
  'docs.2.after': 'Open the link it shows, sign in, and confirm. /craftmcp status shows the connection. The code is valid for 10 minutes.',
  'docs.3.title': 'Connect your AI',
  'docs.3.body': 'Add this URL as a remote MCP server. The client opens a browser to sign in the first time.',
  'docs.3.other': 'Other clients: add a remote (HTTP) MCP server with the URL above.',
  'docs.claude': 'Claude (web and desktop): Settings → Connectors → Add custom connector, and paste the URL.',
  'docs.chatgpt': 'ChatGPT: Settings → Apps & Connectors → Create (developer mode), and paste the URL.',
  'docs.4.title': 'Allow more',
  'docs.4.body': 'By default the AI may read and edit config files. To let it run commands, change allowed-levels in plugins/CraftMCP/config.yml and run /craftmcp reload:',
  'docs.4.after': 'Dangerous commands (op, stop, ban, …) are only run after someone with craftmcp.approve clicks Approve in game.',
  'docs.5.title': 'Try asking',
  'docs.5.examples': 'What is the server’s TPS, and which plugins are installed?|Are there any errors in the latest log?|Set the view distance to 8 and the MOTD to “Welcome!”.|Undo the last change to server.properties.',

  'login.title': 'Sign in to CraftMCP',
  'login.lead': 'One account for your servers and your AI apps.',
  'login.discord': 'Continue with Discord',
  'login.or': 'or',
  'login.email': 'Email',
  'login.sendCode': 'Email me a sign-in code',
  'login.codeSent': 'We sent a 6-digit code to {email}.',
  'login.code': 'Code',
  'login.signIn': 'Sign in',
  'login.otherEmail': 'Use another email',
  'login.terms': 'By signing in you agree that we store your email address and the data described on the home page.',

  'pair.title': 'Connect a server',
  'pair.lead': 'Connect this Minecraft server to your account?',
  'pair.code': 'Pairing code',
  'pair.enterCode': 'Enter the code shown by /craftmcp pair',
  'pair.continue': 'Continue',
  'pair.connect': 'Connect server',
  'pair.done': 'Connected',
  'pair.doneBody': '{name} is now connected. Your AI assistants can use it.',
  'pair.toDashboard': 'Go to the dashboard',
  'pair.unknown': 'This code is unknown or has expired. Run /craftmcp pair again on the server.',

  'consent.title': 'Allow access to your servers?',
  'consent.wants': '{name} wants to use CraftMCP on your behalf.',
  'consent.can': 'It will be able to',
  'consent.can.1': 'see your connected Minecraft servers',
  'consent.can.2': 'use the tools each server allows (by default: read status, logs and config files, and edit config files)',
  'consent.revoke': 'You can revoke this at any time under AI apps.',
  'consent.allow': 'Allow',
  'consent.deny': 'Deny',

  'dash.overview': 'Overview',
  'dash.activity': 'Activity',
  'dash.apps': 'AI apps',
  'dash.settings': 'Settings',
  'dash.signOut': 'Sign out',
  'dash.servers': 'Servers',
  'dash.mcpUrl': 'MCP server URL',
  'dash.mcpUrlHint': 'Add this to your AI client.',
  'dash.howTo': 'How to connect',
  'dash.noServers.title': 'No servers yet',
  'dash.noServers.body': 'Install the plugin and run /craftmcp pair on your server.',
  'dash.recent': 'Recent activity',
  'dash.viewAll': 'View all',
  'dash.noActivity': 'Nothing yet. Activity appears here when your AI uses a server.',

  'server.online': 'Connected',
  'server.offline': 'Offline',
  'server.lastSeen': 'Last seen',
  'server.paired': 'Paired',
  'server.version': 'Software',
  'server.plugin': 'Plugin',
  'server.allowed': 'The AI may',
  'server.allowedOffline': 'Shown while the server is connected',
  'server.tools': 'Tools',
  'server.toolsOffline': 'The tools are listed while the server is connected.',
  'server.rename': 'Rename',
  'server.renameHint': 'Letters, digits, dots, dashes and underscores, up to 32. The AI uses this name.',
  'server.save': 'Save',
  'server.cancel': 'Cancel',
  'server.nameTaken': 'Another server already has this name.',
  'server.remove': 'Remove server',
  'server.removeBody': 'The server is disconnected at once and its token stops working. To use it again, pair it again.',
  'server.removeConfirm': 'Remove {name}',
  'server.back': 'All servers',

  'level.read': 'Read',
  'level.modify': 'Modify',
  'level.command': 'Commands',
  'level.dangerous': 'Dangerous',

  'activity.title': 'Activity',
  'activity.lead': 'What your AI apps did on your servers in the last 90 days. Arguments and results are not stored.',
  'activity.allServers': 'All servers',
  'activity.time': 'Time',
  'activity.server': 'Server',
  'activity.tool': 'Tool',
  'activity.client': 'AI app',
  'activity.result': 'Result',
  'activity.ok': 'OK',
  'activity.failed': 'Failed',
  'activity.more': 'Load more',

  'apps.title': 'AI apps',
  'apps.lead': 'Apps you allowed to use your servers. Revoking stops them at once; they will ask again next time.',
  'apps.none': 'No AI app is connected yet. Add the MCP server URL to your AI client to connect one.',
  'apps.connected': 'Allowed',
  'apps.lastUsed': 'Last used',
  'apps.never': 'Not used yet',
  'apps.revoke': 'Revoke',
  'apps.revokeConfirm': 'Revoke access',

  'settings.title': 'Settings',
  'settings.account': 'Account',
  'settings.email': 'Email',
  'settings.since': 'Member since',
  'settings.methods': 'Sign-in methods',
  'settings.methodsLead': 'Signing in with Discord and with an email code of the same address leads to this account.',
  'settings.emailCode': 'Email code',
  'settings.connected': 'Connected',
  'settings.connect': 'Connect',
  'settings.disconnect': 'Disconnect',
  'settings.language': 'Language',
  'settings.delete': 'Delete account',
  'settings.deleteBody': 'Deletes your account, your servers and the activity log. Connected servers are disconnected. This cannot be undone.',
  'settings.deleteType': 'Type your email address to confirm',
  'settings.deleteConfirm': 'Delete my account',
  'settings.deleteFresh': 'For safety, sign in again and then delete the account.',

  'common.copy': 'Copy',
  'common.copied': 'Copied',
  'common.error': 'Something went wrong. Please try again.',
  'common.loading': 'Loading…',
  'common.notFound': 'Page not found',
  'common.home': 'Back to the home page',
};

type Key = keyof typeof en;

const ja: Record<Key, string> = {
  'nav.docs': 'ドキュメント',
  'nav.github': 'GitHub',
  'nav.signIn': 'サインイン',
  'nav.dashboard': 'ダッシュボード',
  'nav.language': 'English',

  'home.badge': 'プレビュー版・期間中は無料',
  'home.title': 'Minecraft サーバーの運営を、AI との会話で',
  'home.lead': 'CraftMCP を入れると、Claude や ChatGPT などの AI アシスタントが Paper サーバーの面倒を見られるようになります。設定ファイルの調整、ログの調査、ラグの原因探しまで。安全に、あなたが許可した範囲だけで。',
  'home.start': 'はじめる',
  'home.how': 'しくみを見る',
  'home.demo.label': '例',
  'home.demo.user': '朝からラグいってプレイヤーに言われてる。原因を調べて',
  'home.demo.ai': '09:40 ごろから TPS が 14.2 まで落ちています。ログを見ると、world_nether のモブトラップで 3,100 体のエンティティが読み込まれていて、ClearLag は設定ファイルのエラーで動いていませんでした。元のファイルをバックアップしてから設定を直せます。直しますか？',
  'home.steps.title': '3 ステップで使えます',
  'home.steps.1.title': 'プラグインを入れる',
  'home.steps.1.body': 'Paper か Purpur の plugins/ に CraftMCP を入れます。サーバーから外へつなぐので、ポートの開放は要りません。',
  'home.steps.2.title': 'サーバーをつなぐ',
  'home.steps.2.body': '/craftmcp pair を実行してリンクを開き、Discord かメールでサインインします。',
  'home.steps.3.title': 'AI に追加する',
  'home.steps.3.body': 'Claude、ChatGPT、Gemini、Cursor など、MCP に対応した AI に URL を 1 つ追加するだけ。サインインは AI 側が進めます。',
  'home.features.title': 'AI ができること',
  'home.features.lead': '使える機能は、サーバーごとに CraftMCP へ伝えられます。標準では、AI は設定ファイルの確認と編集まで。コマンドはあなたが許可したときだけです。',
  'home.f.status.title': 'サーバーの状態',
  'home.f.status.body': 'TPS、処理時間、メモリ、ワールド、プラグイン、プレイヤー。',
  'home.f.logs.title': 'ログの調査',
  'home.f.logs.body': 'エラーと警告をスタックトレースごと。文字での検索も。',
  'home.f.files.title': '設定ファイルの編集',
  'home.f.files.body': 'YAML・JSON・properties を、書く前に文法チェック。',
  'home.f.backup.title': 'いつでも元に戻せる',
  'home.f.backup.body': '変更の前に必ずバックアップ。そこから復元できます。',
  'home.f.commands.title': 'コマンドの実行',
  'home.f.commands.body': 'コンソールコマンドと、その結果。許可したときだけ。',
  'home.f.servers.title': '複数のサーバー',
  'home.f.servers.body': 'いくつでもつなげて、頼むときにサーバーを選べます。',
  'home.safety.title': '決めるのは、あなた',
  'home.safety.lead': '何を許すかは、AI でも CraftMCP でもなく、あなたのサーバーのプラグインが決めます。',
  'home.s.levels': '閲覧・変更・コマンド・危険の 4 段階。標準で許可しているのは閲覧と変更だけ。',
  'home.s.approval': 'op・stop・ban などの危険なコマンドは、ゲーム内で誰かが [承認] を押すまで実行しません。',
  'home.s.scope': '触れるのは設定ファイルだけ。ワールド、jar、サーバーの外、CraftMCP 自身の設定には触れません。',
  'home.s.secrets': 'パスワード・トークン・Webhook は AI から伏せ、保存するときも元の値を保ちます。',
  'home.s.audit': 'すべての操作をサーバーに記録し、ダッシュボードでも確認できます。',
  'home.s.revoke': 'サーバーや AI アプリはいつでも解除でき、すぐに使えなくなります。',
  'home.clients.title': 'MCP に対応した AI なら、どれでも',
  'home.faq.title': 'よくある質問',
  'home.faq.1.q': '料金はかかりますか？',
  'home.faq.1.a': 'プレビュー期間中は無料です。プラグインと中継はオープンソース（MIT）で、中継を自分で動かすこともできます。',
  'home.faq.2.q': 'どんなデータを保存しますか？',
  'home.faq.2.a': 'メールアドレスか Discord のアカウント、サーバーの名前とバージョン、AI がいつどの機能を使ったか（ファイルの中身、コマンドの結果、会話は保存しません）。操作の履歴は 90 日で消えます。',
  'home.faq.3.q': '対応しているサーバーは？',
  'home.faq.3.a': 'Paper と Purpur の 1.20.6〜26.x、Java 21 以降です。Velocity にも対応する予定です。',
  'home.faq.4.q': 'AI がサーバーを壊しませんか？',
  'home.faq.4.a': '標準では、確認と、バックアップを取ってからの設定ファイルの編集しかできません。それ以上はあなたが自分で許可したときだけで、危険なコマンドは毎回ゲーム内での承認が必要です。',
  'home.cta.title': 'あなたのサーバーで試してみる',
  'home.cta.body': '準備は 5 分ほどで終わります。',

  'footer.tagline': 'Minecraft サーバーに、安全な AI を。',
  'footer.status': '稼働状況',
  'footer.source': 'ソースコード',

  'docs.title': 'はじめかた',
  'docs.lead': 'Paper か Purpur のサーバーを CraftMCP につなぎ、AI アシスタントから使えるようにします。',
  'docs.req': 'Paper か Purpur の 1.20.6〜26.x と、Java 21 以降が必要です。',
  'docs.1.title': 'プラグインを入れる',
  'docs.1.body': 'GitHub から CraftMCP をダウンロードし（./gradlew build で作ることもできます）、jar を plugins/ に入れてサーバーを再起動します。',
  'docs.1.link': 'GitHub のダウンロード',
  'docs.2.title': 'サーバーをつなぐ',
  'docs.2.body': 'コンソールか、ゲーム内で（OP として）次を実行します:',
  'docs.2.after': '表示されたリンクを開いてサインインし、確認します。/craftmcp status で接続を確かめられます。コードは 10 分間有効です。',
  'docs.3.title': 'AI に追加する',
  'docs.3.body': 'この URL を、リモートの MCP サーバーとして追加します。初回はクライアントがブラウザを開いてサインインします。',
  'docs.3.other': 'そのほかのクライアント: 上の URL を、リモート（HTTP）の MCP サーバーとして追加してください。',
  'docs.claude': 'Claude（Web・デスクトップ）: 設定 → コネクタ → カスタムコネクタを追加 で URL を貼り付けます。',
  'docs.chatgpt': 'ChatGPT: 設定 → アプリとコネクタ → 作成（開発者モード）で URL を貼り付けます。',
  'docs.4.title': 'もっと許可する',
  'docs.4.body': '標準では、AI は設定ファイルの確認と編集までです。コマンドも任せたいときは、plugins/CraftMCP/config.yml の allowed-levels を変えて /craftmcp reload します:',
  'docs.4.after': '危険なコマンド（op、stop、ban など）は、craftmcp.approve を持つ人がゲーム内で [承認] を押したときだけ実行されます。',
  'docs.5.title': '頼んでみる',
  'docs.5.examples': 'サーバーの TPS と、入っているプラグインを教えて|最新のログにエラーはある？|描画距離を 8 に、MOTD を「ようこそ！」にして|server.properties の最後の変更を元に戻して',

  'login.title': 'CraftMCP にサインイン',
  'login.lead': 'サーバーと AI アプリを、1 つのアカウントで。',
  'login.discord': 'Discord で続ける',
  'login.or': 'または',
  'login.email': 'メールアドレス',
  'login.sendCode': 'サインインコードを送る',
  'login.codeSent': '{email} に 6 桁のコードを送りました。',
  'login.code': 'コード',
  'login.signIn': 'サインイン',
  'login.otherEmail': '別のメールアドレスにする',
  'login.terms': 'サインインすると、メールアドレスと、トップページに書いたデータを保存することに同意したものとします。',

  'pair.title': 'サーバーをつなぐ',
  'pair.lead': 'この Minecraft サーバーを、あなたのアカウントにつなぎますか？',
  'pair.code': 'ペアリングコード',
  'pair.enterCode': '/craftmcp pair で表示されたコードを入力してください',
  'pair.continue': '次へ',
  'pair.connect': 'つなぐ',
  'pair.done': 'つなぎました',
  'pair.doneBody': '{name} をつなぎました。AI アシスタントから使えます。',
  'pair.toDashboard': 'ダッシュボードへ',
  'pair.unknown': 'このコードは見つからないか、期限が切れています。サーバーで /craftmcp pair をもう一度実行してください。',

  'consent.title': 'サーバーへのアクセスを許可しますか？',
  'consent.wants': '{name} が、あなたの代わりに CraftMCP を使おうとしています。',
  'consent.can': '許可すると、次のことができるようになります',
  'consent.can.1': 'つないだ Minecraft サーバーの一覧を見る',
  'consent.can.2': '各サーバーが許可している機能を使う（標準では、状態・ログ・設定ファイルの確認と、設定ファイルの編集）',
  'consent.revoke': '「AI アプリ」からいつでも取り消せます。',
  'consent.allow': '許可する',
  'consent.deny': '拒否する',

  'dash.overview': '概要',
  'dash.activity': '操作の履歴',
  'dash.apps': 'AI アプリ',
  'dash.settings': '設定',
  'dash.signOut': 'サインアウト',
  'dash.servers': 'サーバー',
  'dash.mcpUrl': 'MCP サーバーの URL',
  'dash.mcpUrlHint': 'AI クライアントに追加してください。',
  'dash.howTo': 'つなぎかた',
  'dash.noServers.title': 'まだサーバーがありません',
  'dash.noServers.body': 'プラグインを入れて、サーバーで /craftmcp pair を実行してください。',
  'dash.recent': '最近の操作',
  'dash.viewAll': 'すべて見る',
  'dash.noActivity': 'まだありません。AI がサーバーを使うと、ここに表示されます。',

  'server.online': '接続中',
  'server.offline': 'オフライン',
  'server.lastSeen': '最後の接続',
  'server.paired': 'つないだ日',
  'server.version': 'ソフトウェア',
  'server.plugin': 'プラグイン',
  'server.allowed': 'AI に許可していること',
  'server.allowedOffline': 'サーバーの接続中に表示されます',
  'server.tools': '機能',
  'server.toolsOffline': '機能の一覧は、サーバーの接続中に表示されます。',
  'server.rename': '名前を変える',
  'server.renameHint': '英数字・ドット・ハイフン・アンダースコアで 32 文字まで。AI はこの名前でサーバーを呼びます。',
  'server.save': '保存',
  'server.cancel': 'キャンセル',
  'server.nameTaken': 'この名前のサーバーがすでにあります。',
  'server.remove': 'サーバーを解除',
  'server.removeBody': 'サーバーはすぐに切断され、そのトークンは使えなくなります。また使うときは、もう一度ペアリングしてください。',
  'server.removeConfirm': '{name} を解除',
  'server.back': 'サーバー一覧',

  'level.read': '閲覧',
  'level.modify': '変更',
  'level.command': 'コマンド',
  'level.dangerous': '危険',

  'activity.title': '操作の履歴',
  'activity.lead': 'AI アプリが過去 90 日にサーバーで行ったこと。引数や結果の中身は保存しません。',
  'activity.allServers': 'すべてのサーバー',
  'activity.time': '日時',
  'activity.server': 'サーバー',
  'activity.tool': '機能',
  'activity.client': 'AI アプリ',
  'activity.result': '結果',
  'activity.ok': '成功',
  'activity.failed': '失敗',
  'activity.more': 'さらに読み込む',

  'apps.title': 'AI アプリ',
  'apps.lead': 'サーバーの利用を許可した AI アプリです。取り消すとすぐに使えなくなり、次に使うときにまた許可を求められます。',
  'apps.none': 'まだ AI アプリがつながっていません。AI クライアントに MCP サーバーの URL を追加すると、ここに表示されます。',
  'apps.connected': '許可した日',
  'apps.lastUsed': '最後に使った日',
  'apps.never': 'まだ使われていません',
  'apps.revoke': '取り消す',
  'apps.revokeConfirm': 'アクセスを取り消す',

  'settings.title': '設定',
  'settings.account': 'アカウント',
  'settings.email': 'メールアドレス',
  'settings.since': '登録日',
  'settings.methods': 'サインインの方法',
  'settings.methodsLead': 'Discord でも、同じアドレスのメールコードでも、このアカウントにサインインできます。',
  'settings.emailCode': 'メールのコード',
  'settings.connected': '連携済み',
  'settings.connect': '連携する',
  'settings.disconnect': '連携を解除',
  'settings.language': '言語',
  'settings.delete': 'アカウントを削除',
  'settings.deleteBody': 'アカウント、サーバー、操作の履歴を削除します。接続中のサーバーは切断されます。元に戻せません。',
  'settings.deleteType': '確認のため、メールアドレスを入力してください',
  'settings.deleteConfirm': 'アカウントを削除する',
  'settings.deleteFresh': '安全のため、もう一度サインインしてから削除してください。',

  'common.copy': 'コピー',
  'common.copied': 'コピーしました',
  'common.error': 'うまくいきませんでした。もう一度お試しください。',
  'common.loading': '読み込み中…',
  'common.notFound': 'ページが見つかりません',
  'common.home': 'トップページへ',
};

const dictionaries: Record<Lang, Record<Key, string>> = { en, ja };

function initialLang(): Lang {
  try {
    const saved = localStorage.getItem('lang');
    if (saved === 'en' || saved === 'ja') return saved;
  } catch {
    // storage may be unavailable
  }
  return navigator.language.toLowerCase().startsWith('ja') ? 'ja' : 'en';
}

interface I18n {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: Key, vars?: Record<string, string | number>) => string;
}

const Context = createContext<I18n | null>(null);

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const setLang = (l: Lang) => {
    setLangState(l);
    try {
      localStorage.setItem('lang', l);
    } catch {
      // not remembered, that is fine
    }
  };
  const t = (key: Key, vars?: Record<string, string | number>) =>
    dictionaries[lang][key].replace(/\{(\w+)\}/g, (_, v: string) => String(vars?.[v] ?? ''));
  return <Context.Provider value={{ lang, setLang, t }}>{children}</Context.Provider>;
}

export function useI18n(): I18n {
  const c = useContext(Context);
  if (!c) throw new Error('useI18n outside I18nProvider');
  return c;
}

/** "3 minutes ago" in the current language. */
export function useRelativeTime() {
  const { lang } = useI18n();
  const rtf = new Intl.RelativeTimeFormat(lang, { numeric: 'auto' });
  return (date: string | Date | null) => {
    if (!date) return '—';
    const s = (new Date(date).getTime() - Date.now()) / 1000;
    const abs = Math.abs(s);
    if (abs < 45) return rtf.format(Math.round(s), 'second');
    if (abs < 2700) return rtf.format(Math.round(s / 60), 'minute');
    if (abs < 79200) return rtf.format(Math.round(s / 3600), 'hour');
    if (abs < 2592000) return rtf.format(Math.round(s / 86400), 'day');
    return new Date(date).toLocaleDateString(lang);
  };
}
