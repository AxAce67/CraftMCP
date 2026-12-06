import fs from 'node:fs';
import path from 'node:path';
import express, { type Express, type NextFunction, type Request as ExRequest, type Response as ExResponse } from 'express';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { oauthProviderAuthServerMetadata } from '@better-auth/oauth-provider';
import type { Pool } from 'pg';
import type { AgentRegistry } from '../agents.js';
import type { ActivityLog } from './activity.js';
import type { Identity } from './identity.js';
import { normaliseCode, type Pairings } from './pairing.js';
import type { ServerStore } from './servers.js';
import type { CloudSettings } from './settings.js';

interface Deps {
  settings: CloudSettings;
  identity: Identity;
  servers: ServerStore;
  activity: ActivityLog;
  pairings: Pairings;
  db: Pool;
  log: (m: string) => void;
}

type Session = NonNullable<Awaited<ReturnType<Identity['auth']['api']['getSession']>>>;
type Authed = ExRequest & { session: Session };

const NAME = /^[A-Za-z0-9_.-]{1,32}$/;
/** Paths the website (single-page app) answers. Anything else that asks for HTML gets its 404 page. */
const PAGES = /^\/(|login|pair|consent|docs|terms|privacy|dashboard(\/.*)?)$/;

const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; "
  + "font-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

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
  const { settings, identity, servers, activity, pairings, db, log } = deps;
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
      fn(req, res).catch(next);
    };

  return (app: Express, registry: AgentRegistry) => {
    app.all('/api/auth/{*rest}', toNodeHandler(auth));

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

    api.use(requireSession);

    api.get('/me', wrap(async (req, res) => {
      const accounts = await db.query(`select "providerId" from account where "userId" = $1`, [user(req).id]);
      const u = user(req);
      res.json({
        id: u.id, email: u.email, name: u.name, image: u.image ?? null, createdAt: u.createdAt,
        providers: accounts.rows.map((a) => a.providerId as string),
        discordAvailable: !!settings.discord,
        mcpUrl: `${settings.publicUrl}/mcp`,
      });
    }));

    const serverJson = (s: Awaited<ReturnType<ServerStore['list']>>[number], ownerId: string) => {
      const agent = registry.get(ownerId, s.name);
      return {
        id: s.id, name: s.name, platform: s.platform, version: agent?.info.version ?? s.version,
        plugin: agent?.info.plugin ?? null, online: !!agent, allowed: agent?.info.allowed ?? [],
        tools: agent?.tools.length ?? null, createdAt: s.createdAt, lastSeen: agent ? new Date() : s.lastSeen,
      };
    };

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
      const name = String(req.body?.name ?? '').trim();
      if (!NAME.test(name)) {
        res.status(400).json({ error: 'invalid name' });
        return;
      }
      const ownerId = user(req).id;
      const before = await servers.get(ownerId, String(req.params.id));
      if (!before) {
        res.status(404).json({ error: 'not found' });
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
      res.json(r.rows.map((x) => ({
        id: x.id, clientId: x.clientId, name: x.name || x.clientId, uri: x.uri ?? null, icon: x.icon ?? null,
        createdAt: x.createdAt, lastUsed: used.get(x.clientId) ?? null,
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
      log(`access of ${clientId} revoked by ${ownerId}`);
      res.status(204).end();
    }));

    api.get('/pair/:code', wrap(async (req, res) => {
      const pending = pairings.get(String(req.params.code));
      if (!pending) {
        res.status(404).json({ error: 'unknown or expired code' });
        return;
      }
      const { name, platform, version } = pending.info;
      res.json({ code: pending.code, name, platform, version });
    }));

    api.post('/pair', wrap(async (req, res) => {
      const code = normaliseCode(String(req.body?.code ?? ''));
      const pending = code ? pairings.get(code) : undefined;
      if (!pending) {
        res.status(404).json({ error: 'unknown or expired code' });
        return;
      }
      const u = user(req);
      const { server, token } = await servers.create(u.id, pending.info.name, pending.info.platform, pending.info.version);
      pairings.complete(code, token, server.name, u.email);
      log(`server ${server.name} paired to ${u.id}`);
      res.json({ id: server.id, name: server.name });
    }));

    api.use((_req, res) => {
      res.status(404).json({ error: 'not found' });
    });
    app.use('/api/v1', api);

    // The website.
    const root = settings.webRoot;
    const index = root ? path.join(root, 'index.html') : '';
    if (root && fs.existsSync(index)) {
      app.get('/account', (_req, res) => res.redirect(301, '/dashboard'));
      app.use('/assets', express.static(path.join(root, 'assets'), { immutable: true, maxAge: '365d', fallthrough: false }));
      app.use(express.static(root, { index: false, maxAge: '1h' }));
      app.use((req, res, next) => {
        if (req.method !== 'GET' || !req.accepts('html') || /^\/(api|mcp|\.well-known|health)(\/|$)/.test(req.path)) {
          next();
          return;
        }
        res.status(PAGES.test(req.path) ? 200 : 404)
          .set('content-security-policy', CSP)
          .set('x-frame-options', 'DENY')
          .set('referrer-policy', 'strict-origin-when-cross-origin')
          .set('cache-control', 'no-cache')
          .sendFile(index);
      });
    } else {
      log('no website build found (set CRAFTMCP_WEB_ROOT); serving the API only');
    }
  };
}
