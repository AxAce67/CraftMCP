import fs from 'node:fs';
import path from 'node:path';
import express, { type Express, type NextFunction, type Request as ExRequest, type Response as ExResponse } from 'express';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { oauthProviderAuthServerMetadata } from '@better-auth/oauth-provider';
import type { Pool } from 'pg';
import { atMost, BROKEN_UPDATE, isMode, type AgentRegistry } from '../agents.js';
import type { ActivityLog } from './activity.js';
import type { LiveFeed } from './live.js';
import { randomUUID } from 'node:crypto';
import type { Identity } from './identity.js';
import { isLang, requestLang } from './lang.js';
import { attr, describePage, readPages, robots, sitemap } from './pages.js';
import { normaliseCode, type Pairings } from './pairing.js';
import { DISCORD_WEBHOOK, type Notifier } from './notify.js';
import { TERMS_VERSION, type ProfileStore } from './profiles.js';
import { projectName, type ProjectStore } from './projects.js';
import { compareVersions, KINDS, type Kind, type Releases } from './releases.js';
import type { Downloads } from './downloads.js';
import { AdminStats } from './admin.js';
import { StatusSource } from './status.js';
import type { ServerStore } from './servers.js';
import type { CloudSettings } from './settings.js';
import { reportError } from './errorTracking.js';

interface Deps {
  settings: CloudSettings;
  identity: Identity;
  servers: ServerStore;
  projects: ProjectStore;
  notifier: Notifier;
  profiles: ProfileStore;
  activity: ActivityLog;
  live: LiveFeed;
  pairings: Pairings;
  releases: Releases;
  downloads: Downloads;
  db: Pool;
  log: (m: string) => void;
}

type Session = NonNullable<Awaited<ReturnType<Identity['auth']['api']['getSession']>>>;
type Authed = ExRequest & { session: Session };

const NAME = /^[A-Za-z0-9_.-]{1,32}$/;
/** How recently someone must have signed in to turn on full access. */
const FRESH_MS = 5 * 60_000;
/** Paths the website (single-page app) answers. Anything else that asks for HTML gets its 404 page. */
const PAGES = /^\/(|login|pair|consent|welcome|docs(\/[a-z-]+)?|download|status|terms|privacy|dashboard(\/.*)?)$/;

const origin = (url: string) => new URL(url).origin;

/** Analytics and error reporting are added only when the operator configures them. */
function webPage({ sentryDsn, umami }: Pick<CloudSettings, 'sentryDsn' | 'umami'>, html: string) {
  const tags = [
    sentryDsn && `<meta name="sentry-dsn" content="${attr(sentryDsn)}" />`,
    umami && `<script defer src="${attr(umami.src)}" data-website-id="${attr(umami.websiteId)}"></script>`,
  ].filter(Boolean).join('\n    ');
  const scripts = umami ? ` ${origin(umami.src)}` : '';
  const connect = [umami && origin(umami.src), sentryDsn && origin(sentryDsn)].filter(Boolean).map((o) => ` ${o}`).join('');
  const csp = `default-src 'self'; script-src 'self'${scripts}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; `
    + `font-src 'self'; connect-src 'self'${connect}; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`;
  return { html: html.replace('<!-- head-tags -->', tags), csp };
}

/** Serves a fetch-style handler from Express (GET only; used for metadata documents). */
function fromFetch(handler: (request: Request) => Promise<Response>, origin: string) {
  return async (req: ExRequest, res: ExResponse) => {
    const response = await handler(new Request(origin + req.originalUrl, { method: req.method, headers: fromNodeHeaders(req.headers) }));
    res.status(response.status);
    response.headers.forEach((v, k) => res.setHeader(k, v));
    res.send(Buffer.from(await response.arrayBuffer()));
  };
}

/** The website, its JSON API (/api/v1) and Better Auth (/api/auth). */
export function cloudRoutes(deps: Deps) {
  const { settings, identity, servers, projects, activity, live, pairings, releases, downloads, notifier, profiles, db, log } = deps;
  /** Signed in with a verified email address listed in CRAFTMCP_ADMIN_EMAILS. */
  const isAdmin = (u: { email: string; emailVerified: boolean }) => u.emailVerified && (settings.admins ?? []).includes(u.email.toLowerCase());
  const { auth } = identity;

  const requireSession = async (req: ExRequest, res: ExResponse, next: NextFunction) => {
    try {
      const session = await auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
      if (!session) {
        res.status(401).json({ error: 'not signed in' });
        return;
      }
      // Changes only from our own pages (the session cookie is SameSite=Lax as well).
      if (req.method !== 'GET' && req.headers.origin !== settings.publicUrl) {
        res.status(403).json({ error: 'cross-origin request' });
        return;
      }
      (req as Authed).session = session;
      next();
    } catch (e) {
      next(e);
    }
  };
  const user = (req: ExRequest) => (req as Authed).session.user;
  const wrap = (fn: (req: ExRequest, res: ExResponse) => Promise<unknown>) =>
    (req: ExRequest, res: ExResponse, next: NextFunction) => {
      fn(req, res).catch((e: unknown) => {
        reportError(e);
        next(e);
      });
    };

  return (app: Express, registry: AgentRegistry) => {
    app.all('/api/auth/{*rest}', toNodeHandler(auth));

    // For the status checks: the database answers (the relay itself is /health).
    app.get('/health/db', wrap(async (_req, res) => {
      try {
        await db.query({ text: 'select 1', query_timeout: 5000 } as never);
        res.set('cache-control', 'no-store').json({ ok: true });
      } catch {
        res.status(503).set('cache-control', 'no-store').json({ ok: false });
      }
    }));

    const asMetadata = fromFetch(oauthProviderAuthServerMetadata(auth), settings.publicUrl);
    for (const p of ['/.well-known/oauth-authorization-server', '/.well-known/oauth-authorization-server/api/auth',
      '/.well-known/openid-configuration', '/.well-known/openid-configuration/api/auth']) {
      app.get(p, asMetadata);
    }
    // Better Auth answers the protected resource metadata (RFC 9728) at the root path itself.
    app.get(['/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/mcp'], toNodeHandler(auth));

    const api = express.Router();
    api.use(express.json({ limit: '16kb' }));

    // Shown on the consent page before signing in, so no session needed.
    api.get('/oauth-client', wrap(async (req, res) => {
      const clientId = String(req.query.client_id ?? '');
      const r = await db.query(`select name, uri, icon from "oauthClient" where "clientId" = $1`, [clientId]);
      const c = r.rows[0];
      res.json({ clientId, name: c?.name || clientId, uri: c?.uri ?? null, icon: c?.icon ?? null });
    }));

    // Shown on the sign-in page.
    const social = (['discord', 'github', 'google'] as const).filter((p) => settings[p]);
    api.get('/sign-in-methods', (_req, res) => {
      res.json({ social, passkey: true, email: true });
    });

    // The status page: the checks Kener runs from another server.
    const status = new StatusSource(settings.statusUrl ?? 'https://status.aki.sh', log);
    api.get('/status', wrap(async (_req, res) => {
      res.set('cache-control', 'public, max-age=60').json(await status.report());
    }));

    // The download page.
    api.get('/releases', wrap(async (_req, res) => {
      res.set('cache-control', 'public, max-age=60').json({ releases: await releases.list() });
    }));

    api.use(requireSession);

    // Until when full access can be turned on without signing in again.
    api.get('/session/fresh', (req, res) => {
      const until = new Date((req as Authed).session.session.createdAt).getTime() + FRESH_MS;
      res.json({ until: until > Date.now() ? new Date(until).toISOString() : null });
    });

    api.get('/me', wrap(async (req, res) => {
      const accounts = await db.query(`select "providerId" from account where "userId" = $1`, [user(req).id]);
      const profile = await profiles.get(user(req).id);
      const u = user(req);
      res.json({
        id: u.id, email: u.email, name: u.name, image: u.image ?? null, createdAt: u.createdAt,
        providers: accounts.rows.map((a) => a.providerId as string),
        discordAvailable: !!settings.discord,
        social,
        // Accounts that have not agreed to the current terms go through the first-time setup.
        onboarded: profile.termsVersion === TERMS_VERSION,
        termsAcceptedAt: profile.termsAcceptedAt,
        mcpUrl: `${settings.publicUrl}/mcp`,
        admin: isAdmin(u),
      });
    }));

    // The site's own numbers (accounts, servers, AI use, downloads), for the accounts in CRAFTMCP_ADMIN_EMAILS.
    const admin = new AdminStats(db, registry, downloads, releases, settings.modrinthProject ?? 'eikySuDW', log);
    api.get('/admin/overview', wrap(async (req, res) => {
      if (!isAdmin(user(req))) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      res.set('cache-control', 'no-store').json(await admin.overview(Number(req.query.days ?? 30)));
    }));

    // The first-time setup: agree to the terms, and make the first project when there is none.
    api.post('/onboarding', wrap(async (req, res) => {
      const owner = user(req).id;
      if (req.body?.acceptTerms !== true) {
        res.status(400).json({ error: 'the terms must be accepted' });
        return;
      }
      let project = null;
      if (typeof req.body?.project === 'string' && req.body.project.trim()) {
        const name = projectName(req.body.project);
        if (!name) {
          res.status(400).json({ error: 'project names are 1 to 40 characters' });
          return;
        }
        if ((await projects.list(owner)).length === 0) project = await projects.create(owner, name);
      }
      await profiles.acceptTerms(owner, req.ip ?? null);
      log(`user ${owner} accepted the terms of ${TERMS_VERSION}`);
      res.json({ ok: true, project });
    }));

    // Dangerous calls waiting for an answer, from every connected server of the account.
    api.get('/approvals', wrap(async (req, res) => {
      const list = registry.list(user(req).id).flatMap((agent) =>
        [...agent.approvals.values()].map((a) => ({ server: agent.info.name, ...a })));
      res.json(list.filter((a) => a.expiresAt > Date.now()).sort((a, b) => a.openedAt - b.openedAt));
    }));

    api.post('/approvals/answer', wrap(async (req, res) => {
      const u = user(req);
      const agent = registry.get(u.id, String(req.body?.server ?? ''));
      const by = u.name || u.email.split('@')[0];
      if (!agent || typeof req.body?.approve !== 'boolean' || !agent.answerApproval(String(req.body?.id ?? ''), req.body.approve, by)) {
        res.status(404).json({ error: 'no such request; it may have been answered or expired' });
        return;
      }
      log(`approval ${String(req.body.id)} on ${agent.info.name} ${req.body.approve ? 'approved' : 'denied'} by ${u.id} on the dashboard`);
      res.status(202).json({ ok: true });
    }));

    // Where to be told about waiting approvals and offline servers. The webhook itself is never sent back.
    const notifyJson = (s: Awaited<ReturnType<Notifier['get']>>) => ({
      lang: s.lang, discord: s.discord, email: s.email, discordWebhook: !!s.discordWebhook,
      discordWebhookHint: s.discordWebhook ? s.discordWebhook.replace(/\/[\w-]+$/, '/…') : null,
    });

    api.get('/notifications', wrap(async (req, res) => {
      res.json(notifyJson(await notifier.get(user(req).id)));
    }));

    api.put('/notifications', wrap(async (req, res) => {
      const b = req.body ?? {};
      const current = await notifier.get(user(req).id);
      let webhook = current.discordWebhook;
      if (b.discordWebhook === null || b.discordWebhook === '') webhook = null;
      else if (typeof b.discordWebhook === 'string') {
        if (!DISCORD_WEBHOOK.test(b.discordWebhook.trim())) {
          res.status(400).json({ error: 'not a Discord webhook URL' });
          return;
        }
        webhook = b.discordWebhook.trim();
      }
      const flag = (v: unknown, fallback: boolean) => (typeof v === 'boolean' ? v : fallback);
      const next = {
        lang: isLang(b.lang) ? b.lang : current.lang,
        discordWebhook: webhook,
        discord: { approvals: flag(b.discord?.approvals, current.discord.approvals), offline: flag(b.discord?.offline, current.discord.offline) },
        email: { approvals: flag(b.email?.approvals, current.email.approvals), offline: flag(b.email?.offline, current.email.offline) },
      };
      await notifier.set(user(req).id, next);
      res.json(notifyJson(next));
    }));

    api.post('/notifications/test', wrap(async (req, res) => {
      const channel = req.body?.channel === 'email' ? 'email' : 'discord';
      const failed = await notifier.test(user(req).id, channel);
      if (failed) {
        res.status(400).json({ error: failed });
        return;
      }
      res.json({ ok: true });
    }));

    // Signed-in browsers. Only ids leave the server, never the session tokens.
    api.get('/sessions', wrap(async (req, res) => {
      const current = (req as Authed).session.session.id;
      const r = await db.query(
        `select id, "userAgent", "ipAddress", "createdAt", "updatedAt" from session
          where "userId" = $1 and "expiresAt" > now() order by "updatedAt" desc`, [user(req).id]);
      res.json(r.rows.map((x) => ({
        id: x.id, userAgent: x.userAgent ?? '', ip: x.ipAddress ?? '', createdAt: x.createdAt, lastActive: x.updatedAt, current: x.id === current,
      })));
    }));

    api.delete('/sessions/:id', wrap(async (req, res) => {
      if (String(req.params.id) === (req as Authed).session.session.id) {
        res.status(400).json({ error: 'sign out instead' });
        return;
      }
      const r = await db.query(`delete from session where id = $1 and "userId" = $2`, [String(req.params.id), user(req).id]);
      res.status(r.rowCount ? 204 : 404).end();
    }));

    api.post('/sessions/sign-out-others', wrap(async (req, res) => {
      const r = await db.query(`delete from session where "userId" = $1 and id <> $2`, [user(req).id, (req as Authed).session.session.id]);
      res.json({ signedOut: r.rowCount ?? 0 });
    }));

    // Everything the account holds, as one JSON file. No tokens or secrets.
    api.get('/export', wrap(async (req, res) => {
      const u = user(req);
      const [accounts, projectList, serverList, apps, access, sessions, calls] = await Promise.all([
        db.query(`select "providerId", "createdAt" from account where "userId" = $1`, [u.id]),
        projects.list(u.id),
        servers.list(u.id),
        db.query(`select c."clientId", c."createdAt", o.name from "oauthConsent" c left join "oauthClient" o on o."clientId" = c."clientId" where c."userId" = $1`, [u.id]),
        projects.accessAll(u.id),
        db.query(`select "userAgent", "ipAddress", "createdAt", "updatedAt" from session where "userId" = $1`, [u.id]),
        db.query(`select server, tool, client, ok, ms, at from craftmcp_activity where owner_id = $1 order by id desc limit 20000`, [u.id]),
      ]);
      const projectName = new Map(projectList.map((p) => [p.id, p.name]));
      const data = {
        exportedAt: new Date(),
        account: { id: u.id, email: u.email, name: u.name, createdAt: u.createdAt,
          signInMethods: accounts.rows.map((a) => ({ method: a.providerId === 'credential' ? 'email-code' : a.providerId, since: a.createdAt })),
          passkeys: (await db.query(`select name, "createdAt" from passkey where "userId" = $1`, [u.id])).rows,
          terms: await profiles.get(u.id) },
        projects: projectList.map((p) => ({ name: p.name, servers: p.servers, createdAt: p.createdAt })),
        servers: serverList.map((s) => ({ name: s.name, project: projectName.get(s.projectId) ?? null, platform: s.platform, version: s.version,
          pairedAt: s.createdAt, lastSeen: s.lastSeen })),
        aiApps: apps.rows.map((a) => ({ name: a.name || a.clientId, allowedAt: a.createdAt,
          projects: access.get(a.clientId)?.map((id) => projectName.get(id)) ?? 'all' })),
        sessions: sessions.rows.map((x) => ({ userAgent: x.userAgent, ip: x.ipAddress, createdAt: x.createdAt, lastActive: x.updatedAt })),
        activity: calls.rows,
      };
      res.setHeader('content-disposition', `attachment; filename="craftmcp-export-${new Date().toISOString().slice(0, 10)}.json"`);
      res.type('application/json').send(JSON.stringify(data, null, 2));
    }));

    const serverJson = (s: Awaited<ReturnType<ServerStore['list']>>[number], ownerId: string) => {
      const agent = registry.get(ownerId, s.name);
      const newest = releases.newest();
      const plugin = agent?.info.plugin ?? null;
      return {
        // A newer CraftMCP release, and whether the plugin can install it itself (update_craftmcp, from 0.4.1).
        update: newest && plugin && compareVersions(newest, plugin) > 0 ? newest : null,
        canUpdate: !!agent?.tools.some((t) => t.name === 'update_craftmcp') && !BROKEN_UPDATE.has(agent.info.plugin),
        id: s.id, projectId: s.projectId, name: s.name, platform: s.platform, version: agent?.info.version ?? s.version,
        plugin: agent?.info.plugin ?? null, online: !!agent, allowed: agent?.info.allowed ?? [],
        // The mode in effect (plugins from 0.4.0 tell it), the highest the dashboard may choose, and the one chosen.
        mode: agent?.info.mode ?? null, maxMode: agent?.info.maxMode ?? null, chosenMode: s.mode,
        tools: agent?.tools.length ?? null, createdAt: s.createdAt, lastSeen: agent ? new Date() : s.lastSeen,
      };
    };

    // The AI's tool calls as they happen (server-sent events): the running ones first, then each start and end.
    api.get('/live', (req, res) => {
      const owner = user(req).id;
      const send = (e: unknown) => res.write(`data: ${JSON.stringify(e)}\n\n`);
      res.writeHead(200, {
        'content-type': 'text/event-stream; charset=utf-8',
        'cache-control': 'no-cache, no-transform',
        'x-accel-buffering': 'no',
      });
      const off = live.subscribe(owner, send);
      if (!off) {
        res.end('event: busy\ndata: {}\n\n');
        return;
      }
      res.write('retry: 5000\n\n');
      for (const e of live.runningOf(owner)) send(e);
      const ping = setInterval(() => res.write(': ping\n\n'), 25_000);
      req.on('close', () => {
        off();
        clearInterval(ping);
      });
    });

    // World backups from the dashboard: the same tools the AI uses, so the plugin's levels and approvals apply.
    api.post('/servers/:id/worlds', wrap(async (req, res) => {
      const u = user(req);
      const s = await servers.get(u.id, String(req.params.id));
      const agent = s && registry.get(u.id, s.name);
      if (!s || !agent) {
        res.status(404).json({ error: 'the server is not connected' });
        return;
      }
      const tool = String(req.body?.tool ?? '');
      const allowed: Record<string, string[]> = {
        list_world_backups: [],
        backup_world: ['world'],
        restore_world: ['backup', 'world', 'x1', 'z1', 'x2', 'z2'],
        cancel_world_restore: ['world'],
        update_craftmcp: ['version'],
      };
      if (!Object.hasOwn(allowed, tool) || !agent.tools.some((t) => t.name === tool)) {
        res.status(400).json({ error: 'this server does not offer that' });
        return;
      }
      const args: Record<string, unknown> = {};
      const given = (req.body?.args ?? {}) as Record<string, unknown>;
      for (const key of allowed[tool]) {
        const v = given[key];
        if (typeof v === 'string' && v.length <= 200 && v !== '') args[key] = v;
        else if (typeof v === 'number' && Number.isInteger(v) && Math.abs(v) <= 30_000_000) args[key] = v;
      }
      const client = 'Dashboard';
      // Opening the page lists the backups; only what changes something is shown as activity.
      const quiet = tool === 'list_world_backups';
      const id = randomUUID();
      const started = Date.now();
      if (!quiet) live.start({ id, owner: u.id, server: s.name, tool, client, at: started });
      const result = await agent.call(tool, args, client, 180_000);
      const record = { id, owner: u.id, server: s.name, tool, client, clientId: '', ok: !result.isError, ms: Date.now() - started };
      if (!quiet) {
        activity.record(record);
        live.end(record);
      }
      res.json({ ok: !result.isError, text: result.text });
    }));

    api.get('/servers', wrap(async (req, res) => {
      res.json((await servers.list(user(req).id)).map((s) => serverJson(s, user(req).id)));
    }));

    api.get('/servers/:id', wrap(async (req, res) => {
      const s = await servers.get(user(req).id, String(req.params.id));
      if (!s) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      const agent = registry.get(user(req).id, s.name);
      res.json({
        ...serverJson(s, user(req).id),
        toolList: agent?.tools.map((t) => ({ name: t.name, description: t.description, level: t.level })) ?? [],
      });
    }));

    api.patch('/servers/:id', wrap(async (req, res) => {
      const ownerId = user(req).id;
      const before = await servers.get(ownerId, String(req.params.id));
      if (!before) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      if (req.body?.mode !== undefined) {
        const mode = req.body.mode;
        if (mode !== null && !isMode(mode)) {
          res.status(400).json({ error: 'unknown mode' });
          return;
        }
        // Full access only right after signing in again (a passkey or an email code), so a stolen session alone
        // cannot hand it out.
        const turningFull = mode === 'full' && before.mode !== 'full';
        if (turningFull && Date.now() - new Date((req as Authed).session.session.createdAt).getTime() > FRESH_MS) {
          res.status(403).json({ error: 'sign in again' });
          return;
        }
        const agent = registry.get(ownerId, before.name);
        if (mode && agent?.info.maxMode && isMode(agent.info.maxMode) && atMost(mode, agent.info.maxMode) !== mode) {
          res.status(400).json({ error: 'above the server\'s max-mode' });
          return;
        }
        const updated = await servers.setMode(ownerId, before.id, mode);
        if (agent) {
          agent.setMode(mode);
          // What the plugin will answer with mode_ok, so the page shows it at once.
          if (mode && agent.info.maxMode) agent.info.mode = mode;
          registry.emit('change', ownerId);
        }
        log(`mode of ${before.name} set to ${mode ?? 'the server setting'} by ${ownerId}`);
        if (turningFull) notifier.fullAccess(ownerId, before.name, requestLang(fromNodeHeaders(req.headers)));
        res.json(serverJson(updated ?? before, ownerId));
        return;
      }
      if (req.body?.projectId !== undefined) {
        const moved = await servers.move(ownerId, before.id, String(req.body.projectId));
        if (!moved) {
          res.status(400).json({ error: 'unknown project' });
          return;
        }
        // Apps limited to some projects may gain or lose this server.
        registry.emit('change');
        if (req.body?.name === undefined) {
          res.json(serverJson(moved, ownerId));
          return;
        }
      }
      const name = String(req.body?.name ?? '').trim();
      if (!NAME.test(name)) {
        res.status(400).json({ error: 'invalid name' });
        return;
      }
      const after = await servers.rename(ownerId, before.id, name);
      if (!after) {
        res.status(409).json({ error: 'name taken' });
        return;
      }
      await activity.renameServer(ownerId, before.name, after.name);
      // The plugin reconnects at once and gets the new name.
      registry.get(ownerId, before.name)?.close('the server was renamed');
      res.json(serverJson(after, ownerId));
    }));

    api.delete('/servers/:id', wrap(async (req, res) => {
      const removed = await servers.remove(user(req).id, String(req.params.id));
      if (!removed) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      registry.get(user(req).id, removed.name)?.close('the server was removed from its account');
      log(`server ${removed.name} removed by ${user(req).id}`);
      res.status(204).end();
    }));

    api.get('/activity', wrap(async (req, res) => {
      res.json(await activity.list(user(req).id, {
        server: req.query.server ? String(req.query.server) : undefined,
        servers: req.query.project
          ? (await servers.list(user(req).id)).filter((s) => s.projectId === String(req.query.project)).map((s) => s.name)
          : undefined,
        limit: req.query.limit ? Number(req.query.limit) : undefined,
        before: req.query.before ? String(req.query.before) : undefined,
      }));
    }));

    api.get('/apps', wrap(async (req, res) => {
      const ownerId = user(req).id;
      const r = await db.query(
        `select c.id, c."clientId", c.scopes, c."createdAt", o.name, o.uri, o.icon
           from "oauthConsent" c left join "oauthClient" o on o."clientId" = c."clientId"
          where c."userId" = $1 order by c."createdAt" desc`, [ownerId]);
      const used = await activity.lastUsed(ownerId);
      const access = await projects.accessAll(ownerId);
      res.json(r.rows.map((x) => ({
        id: x.id, clientId: x.clientId, name: x.name || x.clientId, uri: x.uri ?? null, icon: x.icon ?? null,
        createdAt: x.createdAt, lastUsed: used.get(x.clientId) ?? null, projects: access.get(x.clientId) ?? null,
      })));
    }));

    api.delete('/apps/:id', wrap(async (req, res) => {
      const ownerId = user(req).id;
      const r = await db.query(`delete from "oauthConsent" where id = $1 and "userId" = $2 returning "clientId"`, [String(req.params.id), ownerId]);
      const clientId = r.rows[0]?.clientId;
      if (!clientId) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      await db.query(`delete from "oauthRefreshToken" where "userId" = $1 and "clientId" = $2`, [ownerId, clientId]);
      await db.query(`delete from "oauthAccessToken" where "userId" = $1 and "clientId" = $2`, [ownerId, clientId]);
      await projects.setAccess(ownerId, clientId, null);
      log(`access of ${clientId} revoked by ${ownerId}`);
      res.status(204).end();
    }));

    // Pairing codes are looked up a few times per pairing; many wrong codes from one account is guessing.
    const lookups = new Map<string, number[]>();
    const tooManyLookups = (owner: string) => {
      const now = Date.now();
      const recent = (lookups.get(owner) ?? []).filter((t) => now - t < 10 * 60_000);
      recent.push(now);
      lookups.set(owner, recent);
      if (lookups.size > 10_000) lookups.clear();
      return recent.length > 30;
    };

    api.get('/pair/:code', wrap(async (req, res) => {
      if (tooManyLookups(user(req).id)) {
        res.status(429).json({ error: 'too many tries; wait a few minutes' });
        return;
      }
      const pending = pairings.get(String(req.params.code));
      if (!pending) {
        res.status(404).json({ error: 'unknown or expired code' });
        return;
      }
      const { name, platform, version } = pending.info;
      res.json({ code: pending.code, name, platform, version });
    }));

    api.post('/pair', wrap(async (req, res) => {
      if (tooManyLookups(user(req).id)) {
        res.status(429).json({ error: 'too many tries; wait a few minutes' });
        return;
      }
      const code = normaliseCode(String(req.body?.code ?? ''));
      const pending = code ? pairings.get(code) : undefined;
      if (!pending) {
        res.status(404).json({ error: 'unknown or expired code' });
        return;
      }
      const u = user(req);
      // The name the AI will use; the plugin's suggestion (the server folder's name) when none is given.
      const wanted = typeof req.body?.name === 'string' && req.body.name.trim() ? req.body.name.trim() : pending.info.name;
      if (!NAME.test(wanted)) {
        res.status(400).json({ error: 'invalid server name' });
        return;
      }
      let project = null;
      if (req.body?.newProject !== undefined) {
        const name = projectName(req.body.newProject);
        project = name ? await projects.create(u.id, name) : null;
        if (!project) {
          res.status(name ? 409 : 400).json({ error: name ? 'name taken' : 'invalid project name' });
          return;
        }
      } else if (req.body?.projectId) {
        project = await projects.get(u.id, String(req.body.projectId));
        if (!project) {
          res.status(400).json({ error: 'unknown project' });
          return;
        }
      }
      project ??= await projects.fallback(u.id);
      const { server, token } = await servers.create(u.id, project.id, wanted, pending.info.platform, pending.info.version);
      pairings.complete(code, token, server.name, u.email);
      log(`server ${server.name} paired to ${u.id}`);
      res.json({ id: server.id, name: server.name, projectId: project.id });
    }));

    const projectJson = (p: { id: string; name: string; createdAt: Date; servers?: number }) =>
      ({ id: p.id, name: p.name, createdAt: p.createdAt, servers: p.servers ?? 0 });

    api.get('/projects', wrap(async (req, res) => {
      res.json((await projects.list(user(req).id)).map(projectJson));
    }));

    api.post('/projects', wrap(async (req, res) => {
      const name = projectName(req.body?.name);
      if (!name) {
        res.status(400).json({ error: 'invalid name' });
        return;
      }
      if ((await projects.list(user(req).id)).length >= 50) {
        res.status(400).json({ error: 'too many projects' });
        return;
      }
      const p = await projects.create(user(req).id, name);
      if (!p) {
        res.status(409).json({ error: 'name taken' });
        return;
      }
      res.status(201).json(projectJson(p));
    }));

    api.patch('/projects/:id', wrap(async (req, res) => {
      const name = projectName(req.body?.name);
      if (!name) {
        res.status(400).json({ error: 'invalid name' });
        return;
      }
      const p = await projects.rename(user(req).id, String(req.params.id), name);
      if (p === 'taken') {
        res.status(409).json({ error: 'name taken' });
        return;
      }
      if (!p) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      res.json(projectJson(p));
    }));

    api.delete('/projects/:id', wrap(async (req, res) => {
      const p = await projects.remove(user(req).id, String(req.params.id));
      if (p === 'not-empty') {
        res.status(409).json({ error: 'the project still has servers' });
        return;
      }
      if (!p) {
        res.status(404).json({ error: 'not found' });
        return;
      }
      registry.emit('change');
      res.status(204).end();
    }));

    // Which projects an AI app may use: set on the consent page before allowing, and on the dashboard.
    api.put('/access/:clientId', wrap(async (req, res) => {
      const clientId = String(req.params.clientId);
      const known = await db.query(`select 1 from "oauthClient" where "clientId" = $1`, [clientId]);
      if (!known.rowCount) {
        res.status(404).json({ error: 'unknown app' });
        return;
      }
      const list = req.body?.projects;
      const ids = list === null ? null : Array.isArray(list) ? list.map(String).slice(0, 50) : undefined;
      if (ids === undefined || !(await projects.setAccess(user(req).id, clientId, ids))) {
        res.status(400).json({ error: 'choose at least one project' });
        return;
      }
      registry.emit('change');
      res.json({ projects: await projects.access(user(req).id, clientId) });
    }));

    api.use((_req, res) => {
      res.status(404).json({ error: 'not found' });
    });
    app.use('/api/v1', api);

    // A fixed link to the newest jar, for the docs and for scripts: /download/paper, /download/velocity, and for
    // the mods /download/fabric (the newest Minecraft) or /download/fabric/1.21.1.
    // Both are counted (per day and file only) and then sent on to the jar on GitHub. Not cached, so each counts.
    // The buttons on the download page: one jar of a release, by name.
    app.get('/download/file/:name', wrap(async (req, res) => {
      const file = await releases.file(String(req.params.name));
      if (!file) {
        res.redirect(302, '/download');
        return;
      }
      if (!downloads.isBot(req.headers['user-agent'])) downloads.record(file.name, 'page');
      res.set('cache-control', 'no-store').redirect(302, file.url);
    }));
    app.get('/download/:kind{/:minecraft}', wrap(async (req, res) => {
      const kind = String(req.params.kind) as Kind;
      const minecraft = req.params.minecraft ? String(req.params.minecraft) : undefined;
      const file = KINDS.includes(kind) ? await releases.latest(kind, minecraft) : null;
      if (!file) {
        res.redirect(302, '/download');
        return;
      }
      if (!downloads.isBot(req.headers['user-agent'])) downloads.record(file.name, 'link');
      res.set('cache-control', 'no-store').redirect(302, file.url);
    }));

    // The website.
    const root = settings.webRoot;
    const index = root ? path.join(root, 'index.html') : '';
    if (root && fs.existsSync(index)) {
      const page = webPage(settings, fs.readFileSync(index, 'utf8'));
      const texts = readPages(path.join(root, 'pages.json'));
      app.get('/robots.txt', (_req, res) => { res.type('text/plain').send(robots(settings.publicUrl)); });
      app.get('/sitemap.xml', (_req, res) => { res.type('application/xml').send(sitemap(texts, settings.publicUrl)); });
      app.get('/docs/getting-started', (_req, res) => res.redirect(301, '/docs'));
      app.get('/account', (_req, res) => res.redirect(301, '/dashboard'));
      app.use('/assets', express.static(path.join(root, 'assets'), { immutable: true, maxAge: '365d' }), (_req, res) => {
        // Never cached, so a file missing for a moment (or from an older build) is not remembered by Cloudflare.
        res.status(404).set('cache-control', 'no-store').type('text/plain').send('not found');
      });
      app.use(express.static(root, { index: false, maxAge: '1h' }));
      app.use((req, res, next) => {
        if (req.method !== 'GET' || !req.accepts('html') || /^\/(api|mcp|\.well-known|health)(\/|$)/.test(req.path)) {
          next();
          return;
        }
        res.status(PAGES.test(req.path) ? 200 : 404)
          .set('content-security-policy', page.csp)
          .set('x-frame-options', 'DENY')
          .set('referrer-policy', 'strict-origin-when-cross-origin')
          .set('cache-control', 'no-cache')
          .type('html').send(describePage(page.html, texts, settings.publicUrl, req.path, req.query.lang));
      });
    } else {
      log('no website build found (set CRAFTMCP_WEB_ROOT); serving the API only');
    }
  };
}
