import express, { type Express, type Request as ExRequest, type Response as ExResponse } from 'express';
import { fromNodeHeaders, toNodeHandler } from 'better-auth/node';
import { oauthProviderAuthServerMetadata } from '@better-auth/oauth-provider';
import type { AgentRegistry } from '../agents.js';
import type { Identity } from './identity.js';
import { accountPage, consentPage, homePage, langOf, loginPage, pairPage } from './pages.js';
import type { Pairings } from './pairing.js';
import type { ServerStore } from './servers.js';
import type { CloudSettings } from './settings.js';

interface Deps {
  settings: CloudSettings;
  identity: Identity;
  servers: ServerStore;
  pairings: Pairings;
  log: (m: string) => void;
}

/** Serves a fetch-style handler from Express. */
function fromFetch(handler: (request: Request) => Promise<Response>, origin: string) {
  return async (req: ExRequest, res: ExResponse) => {
    const response = await handler(new Request(origin + req.originalUrl, {
      method: req.method,
      headers: fromNodeHeaders(req.headers),
    }));
    res.status(response.status);
    response.headers.forEach((v, k) => res.setHeader(k, v));
    res.send(Buffer.from(await response.arrayBuffer()));
  };
}

export function cloudRoutes(deps: Deps) {
  const { settings, identity, servers, pairings, log } = deps;
  const { auth } = identity;
  const mcpUrl = `${settings.publicUrl}/mcp`;

  const session = (req: ExRequest) => auth.api.getSession({ headers: fromNodeHeaders(req.headers) });
  /** Form posts must come from our own pages. */
  const sameOrigin = (req: ExRequest) => req.headers.origin === settings.publicUrl
    || (!req.headers.origin && (req.headers.referer ?? '').startsWith(settings.publicUrl + '/'));
  const html = (res: ExResponse, body: string, status = 200) =>
    res.status(status).set('content-type', 'text/html; charset=utf-8')
      .set('content-security-policy', "default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; frame-ancestors 'none'")
      .set('x-frame-options', 'DENY').send(body);

  return (app: Express, registry: AgentRegistry) => {
    app.all('/api/auth/{*rest}', toNodeHandler(auth));

    const asMetadata = fromFetch(oauthProviderAuthServerMetadata(auth), settings.publicUrl);
    for (const path of ['/.well-known/oauth-authorization-server', '/.well-known/oauth-authorization-server/api/auth',
      '/.well-known/openid-configuration', '/.well-known/openid-configuration/api/auth']) {
      app.get(path, asMetadata);
    }
    // Better Auth answers the protected resource metadata (RFC 9728) at the root path itself.
    app.get(['/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/mcp'], toNodeHandler(auth));

    app.get('/', (req, res) => html(res, homePage(langOf(req.headers['accept-language']), mcpUrl)));
    app.get('/login', (req, res) => html(res, loginPage(langOf(req.headers['accept-language']), !!settings.discord)));
    app.get('/consent', async (req, res) => {
      const clientId = String(req.query.client_id ?? '');
      let name = clientId;
      try {
        const client = await auth.api.getOAuthClientPublic({ query: { client_id: clientId }, headers: fromNodeHeaders(req.headers) });
        name = (client as { client_name?: string })?.client_name || clientId;
      } catch {
        // unknown clients keep their id as the name
      }
      html(res, consentPage(langOf(req.headers['accept-language']), name));
    });

    const urlencoded = express.urlencoded({ extended: false, limit: '4kb' });

    app.get('/pair', async (req, res) => {
      const code = String(req.query.code ?? '');
      if (!(await session(req))) {
        res.redirect(`/login?next=${encodeURIComponent(`/pair?code=${code}`)}`);
        return;
      }
      const pending = pairings.get(code);
      html(res, pairPage(langOf(req.headers['accept-language']), code, pending ? pending.info : null, false), pending ? 200 : 404);
    });

    app.post('/pair', urlencoded, async (req, res) => {
      const s = await session(req);
      const lang = langOf(req.headers['accept-language']);
      if (!s || !sameOrigin(req)) {
        res.status(403).end();
        return;
      }
      const code = String(req.body?.code ?? '');
      const pending = pairings.get(code);
      if (!pending) {
        html(res, pairPage(lang, code, null, false), 404);
        return;
      }
      const { server, token } = await servers.create(s.user.id, pending.info.name, pending.info.platform, pending.info.version);
      pairings.complete(code, token, server.name, s.user.email);
      log(`server ${server.name} paired to ${s.user.id}`);
      html(res, pairPage(lang, code, null, true));
    });

    app.get('/account', async (req, res) => {
      const s = await session(req);
      if (!s) {
        res.redirect('/login?next=/account');
        return;
      }
      const list = (await servers.list(s.user.id)).map((sv) => ({
        id: sv.id, name: sv.name, version: sv.version, online: !!registry.get(s.user.id, sv.name),
      }));
      html(res, accountPage(langOf(req.headers['accept-language']), s.user.email, mcpUrl, list));
    });

    app.post('/account/servers/:id/remove', urlencoded, async (req, res) => {
      const s = await session(req);
      if (!s || !sameOrigin(req)) {
        res.status(403).end();
        return;
      }
      const removed = await servers.remove(s.user.id, req.params.id);
      if (removed) {
        registry.get(s.user.id, removed.name)?.close('the server was removed from its account');
        log(`server ${removed.name} removed by ${s.user.id}`);
      }
      res.redirect(303, '/account');
    });
  };
}
