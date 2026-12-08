import type { Pool } from 'pg';
import type { Agent, AgentRegistry, ApprovalRequest } from '../agents.js';
import { isLang, type Lang } from './lang.js';
import { mails, type Mail } from './mail.js';

export interface NotifySettings {
  lang: Lang;
  discordWebhook: string | null;
  discord: { approvals: boolean; offline: boolean };
  email: { approvals: boolean; offline: boolean };
}

type Event = 'approvals' | 'offline';

/** Only Discord's own webhook addresses, so this cannot be used to make the relay call anything else. */
export const DISCORD_WEBHOOK = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d{5,25}\/[\w-]{20,100}$/;

/** A server that stays disconnected this long is reported. Restarts are shorter. */
export const OFFLINE_AFTER_MS = 3 * 60_000;
/** Full access turned on for several servers within this long is told in one email. */
export const FULL_BATCH_MS = 60_000;
const PER_WINDOW = 20;
const WINDOW_MS = 10 * 60_000;

const DEFAULTS: NotifySettings = {
  lang: 'en', discordWebhook: null, discord: { approvals: true, offline: true }, email: { approvals: false, offline: false },
};

interface NotifyWords {
  approval: (server: string, client: string, summary: string, seconds: number) => Message;
  offline: (server: string) => Message;
  online: (server: string) => Message;
  fullAccess: (server: string) => Message;
  test: Message;
  /** Link to the dashboard, and to the approvals page. */
  link: string;
  approve: string;
}

const msg = (title: string, body: string): Message => ({ title, body });

const text: Record<Lang, NotifyWords> = {
  ja: {
    approval: (server, client, summary, seconds) => ({
      title: `承認待ち: ${server}`,
      body: `${client} が「${summary}」を実行しようとしています。${seconds} 秒以内に答えないと、実行されません。`,
      details: [['サーバー', server], ['アプリ', client], ['操作', summary]],
      short: `AI アプリが、承認の必要な操作を実行しようとしています。${seconds} 秒以内に答えないと、実行されません。`,
    }),
    offline: (s) => msg(`${s} がオフラインです`, `${s} が 3 分以上 CraftMCP につながっていません。サーバーが止まっていないか確かめてください。`),
    online: (s) => msg(`${s} がオンラインに戻りました`, `${s} がまた CraftMCP につながりました。`),
    fullAccess: (s) => msg(`フルアクセスになりました: ${s}`, `ダッシュボードで ${s} の AI のモードがフルアクセスに変わりました。AI はすべての操作を承認なしで実行できます。心当たりがなければ、すぐにモードを戻し、CraftMCP のサインイン中の端末とパスキーを確かめてください。`),
    test: msg('CraftMCP のテスト通知', 'この通知が届けば、設定はできています。'),
    link: 'ダッシュボードで開く',
    approve: '承認待ちを開く',
  },
  en: {
    approval: (server, client, summary, seconds) => ({
      title: `Waiting for approval: ${server}`,
      body: `${client} wants to run "${summary}". Answer within ${seconds} seconds, or it will not run.`,
      details: [['Server', server], ['App', client], ['Action', summary]],
      short: `An AI app wants to do something that needs your approval. Answer within ${seconds} seconds, or it will not run.`,
    }),
    offline: (s) => msg(`${s} is offline`, `${s} has not been connected to CraftMCP for more than 3 minutes. Check whether the server is running.`),
    online: (s) => msg(`${s} is back online`, `${s} is connected to CraftMCP again.`),
    fullAccess: (s) => msg(`Full access turned on: ${s}`, `The AI mode of ${s} was set to Full access on the dashboard. The AI can now do anything without approval. If this was not you, change the mode back at once and check your CraftMCP sessions and passkeys.`),
    test: msg('CraftMCP test notification', 'If you can read this, notifications are set up.'),
    link: 'Open the dashboard',
    approve: 'Open approvals',
  },
  'zh-CN': {
    approval: (server, client, summary, seconds) => ({
      title: `待批准：${server}`,
      body: `${client} 想要执行“${summary}”。如果 ${seconds} 秒内没有回应，将不会执行。`,
      details: [['服务器', server], ['应用', client], ['操作', summary]],
      short: `有 AI 应用想要执行需要批准的操作。如果 ${seconds} 秒内没有回应，将不会执行。`,
    }),
    offline: (s) => msg(`${s} 已离线`, `${s} 已超过 3 分钟没有连接到 CraftMCP。请检查服务器是否正在运行。`),
    online: (s) => msg(`${s} 已恢复在线`, `${s} 已重新连接到 CraftMCP。`),
    fullAccess: (s) => msg(`已开启完全访问：${s}`, `${s} 的 AI 模式已在控制台中设为“完全访问”。AI 现在无需批准即可执行任何操作。如果这不是你本人操作，请立即改回模式，并检查 CraftMCP 的登录设备和通行密钥。`),
    test: msg('CraftMCP 测试通知', '如果你收到了这条通知，说明设置已经完成。'),
    link: '在控制台中打开',
    approve: '打开待批准',
  },
  'zh-TW': {
    approval: (server, client, summary, seconds) => ({
      title: `待核准：${server}`,
      body: `${client} 想要執行「${summary}」。如果 ${seconds} 秒內沒有回應，就不會執行。`,
      details: [['伺服器', server], ['應用程式', client], ['操作', summary]],
      short: `有 AI 應用程式想要執行需要核准的操作。如果 ${seconds} 秒內沒有回應，就不會執行。`,
    }),
    offline: (s) => msg(`${s} 已離線`, `${s} 已超過 3 分鐘沒有連線到 CraftMCP。請確認伺服器是否正在運作。`),
    online: (s) => msg(`${s} 已恢復上線`, `${s} 已重新連線到 CraftMCP。`),
    fullAccess: (s) => msg(`已開啟完全存取：${s}`, `${s} 的 AI 模式已在控制台中設為「完全存取」。AI 現在不需核准就能執行任何操作。如果這不是你本人操作，請立即改回模式，並檢查 CraftMCP 的登入裝置和密碼金鑰。`),
    test: msg('CraftMCP 測試通知', '如果你收到了這則通知，表示設定已經完成。'),
    link: '在控制台中開啟',
    approve: '開啟待核准',
  },
  ko: {
    approval: (server, client, summary, seconds) => ({
      title: `승인 대기: ${server}`,
      body: `${client}이(가) "${summary}"을(를) 실행하려고 합니다. ${seconds}초 안에 응답하지 않으면 실행되지 않습니다.`,
      details: [['서버', server], ['앱', client], ['작업', summary]],
      short: `AI 앱이 승인이 필요한 작업을 실행하려고 합니다. ${seconds}초 안에 응답하지 않으면 실행되지 않습니다.`,
    }),
    offline: (s) => msg(`${s}이(가) 오프라인입니다`, `${s}이(가) 3분 넘게 CraftMCP에 연결되지 않았습니다. 서버가 실행 중인지 확인하세요.`),
    online: (s) => msg(`${s}이(가) 다시 온라인입니다`, `${s}이(가) CraftMCP에 다시 연결되었습니다.`),
    fullAccess: (s) => msg(`전체 권한이 켜졌습니다: ${s}`, `대시보드에서 ${s}의 AI 모드가 전체 권한으로 바뀌었습니다. 이제 AI는 승인 없이 모든 작업을 할 수 있습니다. 본인이 한 것이 아니라면 바로 모드를 되돌리고 CraftMCP의 로그인 기기와 패스키를 확인하세요.`),
    test: msg('CraftMCP 테스트 알림', '이 알림이 보이면 설정이 완료된 것입니다.'),
    link: '대시보드에서 열기',
    approve: '승인 대기 열기',
  },
  es: {
    approval: (server, client, summary, seconds) => ({
      title: `Esperando aprobación: ${server}`,
      body: `${client} quiere ejecutar «${summary}». Responde en ${seconds} segundos o no se ejecutará.`,
      details: [['Servidor', server], ['App', client], ['Acción', summary]],
      short: `Una app de IA quiere hacer algo que necesita tu aprobación. Responde en ${seconds} segundos o no se ejecutará.`,
    }),
    offline: (s) => msg(`${s} está desconectado`, `${s} lleva más de 3 minutos sin conectarse a CraftMCP. Comprueba si el servidor está en marcha.`),
    online: (s) => msg(`${s} vuelve a estar conectado`, `${s} se ha vuelto a conectar a CraftMCP.`),
    fullAccess: (s) => msg(`Acceso total activado: ${s}`, `El modo de IA de ${s} se cambió a Acceso total en el panel. La IA puede hacer cualquier cosa sin aprobación. Si no fuiste tú, vuelve a cambiar el modo enseguida y revisa tus sesiones y llaves de acceso de CraftMCP.`),
    test: msg('Notificación de prueba de CraftMCP', 'Si puedes leer esto, las notificaciones están configuradas.'),
    link: 'Abrir el panel',
    approve: 'Abrir aprobaciones',
  },
  fr: {
    approval: (server, client, summary, seconds) => ({
      title: `En attente d’approbation : ${server}`,
      body: `${client} veut exécuter « ${summary} ». Répondez dans les ${seconds} secondes, sinon rien ne sera exécuté.`,
      details: [['Serveur', server], ['Application', client], ['Action', summary]],
      short: `Une application IA veut faire quelque chose qui nécessite votre accord. Répondez dans les ${seconds} secondes, sinon rien ne sera exécuté.`,
    }),
    offline: (s) => msg(`${s} est hors ligne`, `${s} n’est plus connecté à CraftMCP depuis plus de 3 minutes. Vérifiez que le serveur tourne.`),
    online: (s) => msg(`${s} est de nouveau en ligne`, `${s} est de nouveau connecté à CraftMCP.`),
    fullAccess: (s) => msg(`Accès complet activé : ${s}`, `Le mode IA de ${s} a été passé en Accès complet depuis le tableau de bord. L’IA peut désormais tout faire sans approbation. Si ce n’était pas vous, rétablissez le mode tout de suite et vérifiez vos sessions et clés d’accès CraftMCP.`),
    test: msg('Notification de test CraftMCP', 'Si vous lisez ceci, les notifications sont configurées.'),
    link: 'Ouvrir le tableau de bord',
    approve: 'Ouvrir les approbations',
  },
  pt: {
    approval: (server, client, summary, seconds) => ({
      title: `Aguardando aprovação: ${server}`,
      body: `${client} quer executar “${summary}”. Responda em até ${seconds} segundos, ou não será executado.`,
      details: [['Servidor', server], ['App', client], ['Ação', summary]],
      short: `Um app de IA quer fazer algo que precisa da sua aprovação. Responda em até ${seconds} segundos, ou não será executado.`,
    }),
    offline: (s) => msg(`${s} está offline`, `${s} está há mais de 3 minutos sem se conectar ao CraftMCP. Verifique se o servidor está rodando.`),
    online: (s) => msg(`${s} voltou a ficar online`, `${s} se conectou ao CraftMCP novamente.`),
    fullAccess: (s) => msg(`Acesso total ativado: ${s}`, `O modo de IA de ${s} foi alterado para Acesso total no painel. A IA agora pode fazer qualquer coisa sem aprovação. Se não foi você, volte o modo imediatamente e verifique suas sessões e chaves de acesso do CraftMCP.`),
    test: msg('Notificação de teste do CraftMCP', 'Se você está lendo isto, as notificações estão configuradas.'),
    link: 'Abrir o painel',
    approve: 'Abrir aprovações',
  },
};

/** short replaces body in emails, where the details are shown in a box. */
interface Message { title: string; body: string; details?: [string, string][]; short?: string }

const COLORS = { approvals: 0xd97706, offline: 0xdc2626, online: 0x16a34a, test: 0x2563eb };

/** Tells account owners about waiting approvals and servers that went offline, on Discord and by email. */
export class Notifier {
  private readonly offlineTimers = new Map<string, NodeJS.Timeout>();
  /** Servers given full access lately, by account: told in one email when FULL_BATCH_MS have passed. */
  private readonly fullBatches = new Map<string, { servers: string[]; timer: NodeJS.Timeout }>();
  /** Servers reported offline, so their return is reported too. */
  private readonly reportedDown = new Set<string>();
  private readonly sent = new Map<string, number[]>();

  constructor(private readonly db: Pool, private readonly publicUrl: string,
              private readonly mail: (to: string, m: Mail) => Promise<void>,
              private readonly log: (m: string) => void, private readonly offlineAfterMs = OFFLINE_AFTER_MS,
              private readonly fullBatchMs = FULL_BATCH_MS) {}

  async migrate(): Promise<void> {
    await this.db.query(`
      create table if not exists craftmcp_notify (
        owner_id text primary key references "user"(id) on delete cascade,
        lang text not null default 'en',
        discord_webhook text,
        discord_approvals boolean not null default true,
        discord_offline boolean not null default true,
        email_approvals boolean not null default false,
        email_offline boolean not null default false
      )`);
  }

  watch(registry: AgentRegistry): void {
    registry.on('approval', (agent: Agent, request: ApprovalRequest) => {
      const seconds = Math.max(0, Math.round((request.expiresAt - Date.now()) / 1000));
      void this.send(agent.owner, 'approvals', (l) => text[l].approval(agent.info.name, request.client || 'AI', request.summary, seconds),
        COLORS.approvals, '/dashboard/approvals');
    });
    registry.on('disconnected', (agent: Agent) => {
      const key = `${agent.owner}\u0000${agent.info.name}`;
      clearTimeout(this.offlineTimers.get(key));
      this.offlineTimers.set(key, setTimeout(() => {
        this.offlineTimers.delete(key);
        if (registry.get(agent.owner, agent.info.name)) return;
        void this.serverExists(agent.owner, agent.info.name).then((exists) => {
          if (!exists) return; // removed or renamed
          this.reportedDown.add(key);
          return this.send(agent.owner, 'offline', (l) => text[l].offline(agent.info.name), COLORS.offline, '/dashboard');
        });
      }, this.offlineAfterMs).unref());
    });
    registry.on('connected', (agent: Agent) => {
      const key = `${agent.owner}\u0000${agent.info.name}`;
      clearTimeout(this.offlineTimers.get(key));
      this.offlineTimers.delete(key);
      if (this.reportedDown.delete(key)) {
        void this.send(agent.owner, 'offline', (l) => text[l].online(agent.info.name), COLORS.online, '/dashboard');
      }
    });
  }

  /**
   * A server was given full access on the dashboard. This is about the account's safety, so it goes to the account's
   * address whatever the other notification choices are. Not to Discord: a webhook posts in a channel others read.
   * Servers changed one after another are told in one email, sent FULL_BATCH_MS after the first.
   */
  fullAccess(owner: string, server: string, lang: Lang): void {
    const batch = this.fullBatches.get(owner);
    if (batch) {
      if (!batch.servers.includes(server)) batch.servers.push(server);
      return;
    }
    const servers = [server];
    this.fullBatches.set(owner, {
      servers,
      timer: setTimeout(() => {
        this.fullBatches.delete(owner);
        void this.sendFullAccess(owner, servers, lang);
      }, this.fullBatchMs).unref(),
    });
  }

  /** In the language the dashboard was shown in when it was turned on. */
  private async sendFullAccess(owner: string, servers: string[], lang: Lang): Promise<void> {
    try {
      const m = text[lang].fullAccess(servers.join(lang === 'ja' || lang.startsWith('zh') ? '、' : ', '));
      const to = await this.email(owner);
      if (to && this.allow(`${owner}:email`)) {
        await this.mail(to, this.mailFor(m, '/dashboard', lang))
          .catch((e) => this.log(`email notification for ${owner} failed: ${(e as Error).message}`));
      }
    } catch (e) {
      this.log(`notification for ${owner} failed: ${(e as Error).message}`);
    }
  }

  async get(owner: string): Promise<NotifySettings> {
    const r = await this.db.query(`select * from craftmcp_notify where owner_id = $1`, [owner]);
    const x = r.rows[0];
    if (!x) return structuredClone(DEFAULTS);
    return {
      lang: isLang(x.lang) ? x.lang : 'en',
      discordWebhook: x.discord_webhook ?? null,
      discord: { approvals: x.discord_approvals, offline: x.discord_offline },
      email: { approvals: x.email_approvals, offline: x.email_offline },
    };
  }

  async set(owner: string, s: NotifySettings): Promise<void> {
    await this.db.query(
      `insert into craftmcp_notify (owner_id, lang, discord_webhook, discord_approvals, discord_offline, email_approvals, email_offline)
       values ($1, $2, $3, $4, $5, $6, $7)
       on conflict (owner_id) do update set lang = $2, discord_webhook = $3, discord_approvals = $4, discord_offline = $5,
         email_approvals = $6, email_offline = $7`,
      [owner, s.lang, s.discordWebhook, s.discord.approvals, s.discord.offline, s.email.approvals, s.email.offline]);
  }

  /** Sends a test to one channel now; the error message when it fails. */
  async test(owner: string, channel: 'discord' | 'email'): Promise<string | null> {
    const s = await this.get(owner);
    const m = text[s.lang].test;
    try {
      if (channel === 'discord') {
        if (!s.discordWebhook) return 'no webhook';
        await this.discord(s.discordWebhook, m.title, m.body, COLORS.test, '/dashboard/settings/notifications', s.lang);
      } else {
        const to = await this.email(owner);
        if (!to) return 'no email';
        await this.mail(to, this.mailFor(m, '/dashboard/settings/notifications', s.lang));
      }
      return null;
    } catch (e) {
      return (e as Error).message;
    }
  }

  private async send(owner: string, event: Event, make: (l: Lang) => Message, color: number, path: string) {
    try {
      const s = await this.get(owner);
      const m = make(s.lang);
      if (s.discordWebhook && s.discord[event] && this.allow(`${owner}:discord`)) {
        await this.discord(s.discordWebhook, m.title, m.body, color, path, s.lang)
          .catch((e) => this.log(`discord notification for ${owner} failed: ${(e as Error).message}`));
      }
      if (s.email[event] && this.allow(`${owner}:email`)) {
        const to = await this.email(owner);
        if (to) {
          await this.mail(to, this.mailFor(m, path, s.lang))
            .catch((e) => this.log(`email notification for ${owner} failed: ${(e as Error).message}`));
        }
      }
    } catch (e) {
      this.log(`notification for ${owner} failed: ${(e as Error).message}`);
    }
  }

  private async discord(webhook: string, title: string, body: string, color: number, path: string, lang: Lang) {
    const r = await fetch(webhook, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: 'CraftMCP',
        allowed_mentions: { parse: [] },
        embeds: [{ title, description: `${body}\n\n[${text[lang].link}](${this.publicUrl}${path})`, color, timestamp: new Date().toISOString() }],
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) throw new Error(`Discord answered ${r.status}`);
  }

  private mailFor(m: Message, path: string, lang: Lang): Mail {
    const label = path === '/dashboard/approvals' ? text[lang].approve : text[lang].link;
    return mails.notification(lang, this.publicUrl, { ...m, body: m.short ?? m.body, button: { label, path } });
  }

  private async email(owner: string): Promise<string | null> {
    const r = await this.db.query(`select email from "user" where id = $1`, [owner]);
    return r.rows[0]?.email ?? null;
  }

  private async serverExists(owner: string, name: string): Promise<boolean> {
    const r = await this.db.query(`select 1 from craftmcp_server where owner_id = $1 and name = $2`, [owner, name]);
    return (r.rowCount ?? 0) > 0;
  }

  /** At most PER_WINDOW messages per channel and account in WINDOW_MS. */
  private allow(key: string): boolean {
    const now = Date.now();
    const recent = (this.sent.get(key) ?? []).filter((t) => t > now - WINDOW_MS);
    if (recent.length >= PER_WINDOW) {
      this.sent.set(key, recent);
      return false;
    }
    recent.push(now);
    this.sent.set(key, recent);
    return true;
  }
}
