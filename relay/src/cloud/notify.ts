import type { Pool } from 'pg';
import type { Agent, AgentRegistry, ApprovalRequest } from '../agents.js';
import { mails, type Mail } from './mail.js';

export interface NotifySettings {
  lang: 'ja' | 'en';
  discordWebhook: string | null;
  discord: { approvals: boolean; offline: boolean };
  email: { approvals: boolean; offline: boolean };
}

type Event = 'approvals' | 'offline';

/** Only Discord's own webhook addresses, so this cannot be used to make the relay call anything else. */
export const DISCORD_WEBHOOK = /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/webhooks\/\d{5,25}\/[\w-]{20,100}$/;

/** A server that stays disconnected this long is reported. Restarts are shorter. */
export const OFFLINE_AFTER_MS = 3 * 60_000;
const PER_WINDOW = 20;
const WINDOW_MS = 10 * 60_000;

const DEFAULTS: NotifySettings = {
  lang: 'en', discordWebhook: null, discord: { approvals: true, offline: true }, email: { approvals: false, offline: false },
};

const text = {
  approval: {
    ja: (server: string, client: string, summary: string, seconds: number): Message => ({
      title: `承認待ち: ${server}`,
      body: `${client} が「${summary}」を実行しようとしています。${seconds} 秒以内に答えないと、実行されません。`,
      details: [['サーバー', server], ['アプリ', client], ['操作', summary]],
      short: `AI アプリが、承認の必要な操作を実行しようとしています。${seconds} 秒以内に答えないと、実行されません。`,
    }),
    en: (server: string, client: string, summary: string, seconds: number): Message => ({
      title: `Waiting for approval: ${server}`,
      body: `${client} wants to run "${summary}". Answer within ${seconds} seconds, or it will not run.`,
      details: [['Server', server], ['App', client], ['Action', summary]],
      short: `An AI app wants to do something that needs your approval. Answer within ${seconds} seconds, or it will not run.`,
    }),
  },
  offline: {
    ja: (server: string) => ({ title: `${server} がオフラインです`, body: `${server} が 3 分以上 CraftMCP につながっていません。サーバーが止まっていないか確かめてください。` }),
    en: (server: string) => ({ title: `${server} is offline`, body: `${server} has not been connected to CraftMCP for more than 3 minutes. Check whether the server is running.` }),
  },
  online: {
    ja: (server: string) => ({ title: `${server} がオンラインに戻りました`, body: `${server} がまた CraftMCP につながりました。` }),
    en: (server: string) => ({ title: `${server} is back online`, body: `${server} is connected to CraftMCP again.` }),
  },
  test: {
    ja: () => ({ title: 'CraftMCP のテスト通知', body: 'この通知が届けば、設定はできています。' }),
    en: () => ({ title: 'CraftMCP test notification', body: 'If you can read this, notifications are set up.' }),
  },
  link: { ja: 'ダッシュボードで開く', en: 'Open the dashboard' },
  approve: { ja: '承認待ちを開く', en: 'Open approvals' },
};

/** short replaces body in emails, where the details are shown in a box. */
interface Message { title: string; body: string; details?: [string, string][]; short?: string }

const COLORS = { approvals: 0xd97706, offline: 0xdc2626, online: 0x16a34a, test: 0x2563eb };

/** Tells account owners about waiting approvals and servers that went offline, on Discord and by email. */
export class Notifier {
  private readonly offlineTimers = new Map<string, NodeJS.Timeout>();
  /** Servers reported offline, so their return is reported too. */
  private readonly reportedDown = new Set<string>();
  private readonly sent = new Map<string, number[]>();

  constructor(private readonly db: Pool, private readonly publicUrl: string,
              private readonly mail: (to: string, m: Mail) => Promise<void>,
              private readonly log: (m: string) => void, private readonly offlineAfterMs = OFFLINE_AFTER_MS) {}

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
      void this.send(agent.owner, 'approvals', (l) => text.approval[l](agent.info.name, request.client || 'AI', request.summary, seconds),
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
          return this.send(agent.owner, 'offline', (l) => text.offline[l](agent.info.name), COLORS.offline, '/dashboard');
        });
      }, this.offlineAfterMs).unref());
    });
    registry.on('connected', (agent: Agent) => {
      const key = `${agent.owner}\u0000${agent.info.name}`;
      clearTimeout(this.offlineTimers.get(key));
      this.offlineTimers.delete(key);
      if (this.reportedDown.delete(key)) {
        void this.send(agent.owner, 'offline', (l) => text.online[l](agent.info.name), COLORS.online, '/dashboard');
      }
    });
  }

  async get(owner: string): Promise<NotifySettings> {
    const r = await this.db.query(`select * from craftmcp_notify where owner_id = $1`, [owner]);
    const x = r.rows[0];
    if (!x) return structuredClone(DEFAULTS);
    return {
      lang: x.lang === 'ja' ? 'ja' : 'en',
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
    const m = text.test[s.lang]();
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

  private async send(owner: string, event: Event, make: (l: 'ja' | 'en') => Message, color: number, path: string) {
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

  private async discord(webhook: string, title: string, body: string, color: number, path: string, lang: 'ja' | 'en') {
    const r = await fetch(webhook, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        username: 'CraftMCP',
        allowed_mentions: { parse: [] },
        embeds: [{ title, description: `${body}\n\n[${text.link[lang]}](${this.publicUrl}${path})`, color, timestamp: new Date().toISOString() }],
      }),
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
    });
    if (!r.ok) throw new Error(`Discord answered ${r.status}`);
  }

  private mailFor(m: Message, path: string, lang: 'ja' | 'en'): Mail {
    const label = path === '/dashboard/approvals' ? text.approve[lang] : text.link[lang];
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
