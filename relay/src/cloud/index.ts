import pg from 'pg';
import { getMigrations } from 'better-auth/db/migration';
import { createRelay, type Relay } from '../relay.js';
import type { Agent } from '../agents.js';
import { ActivityLog } from './activity.js';
import { Downloads } from './downloads.js';
import { cloudAuthenticator, createIdentity, type IdentityHooks } from './identity.js';
import { Pairings } from './pairing.js';
import { cloudRoutes } from './routes.js';
import { Notifier } from './notify.js';
import { ProfileStore } from './profiles.js';
import { ProjectStore } from './projects.js';
import { LiveFeed } from './live.js';
import { Releases } from './releases.js';
import { ServerStore } from './servers.js';
import type { CloudSettings } from './settings.js';

export interface CloudRelay {
  relay: Relay;
  db: pg.Pool;
  close(): Promise<void>;
}

/** The hosted relay: accounts, OAuth for MCP clients, pairing, and the relay itself. */
export async function startCloud(settings: CloudSettings, options: { host: string; port: number; timeoutMs: number },
                                 log: (m: string) => void): Promise<CloudRelay> {
  const db = new pg.Pool({ connectionString: settings.databaseUrl, max: 10 });
  // Without a listener, an idle connection dropped by a database restart ends the process.
  db.on('error', (e) => log(`idle database connection lost: ${e.message}`));
  const hooks: IdentityHooks = {};
  const identity = createIdentity(settings, db, log, hooks);
  const { runMigrations } = await getMigrations(identity.auth.options);
  await runMigrations();
  const servers = new ServerStore(db);
  await servers.migrate();
  const projects = new ProjectStore(db);
  await projects.migrate();
  const notifier = new Notifier(db, settings.publicUrl, identity.mail, log, settings.offlineAfterMs);
  await notifier.migrate();
  const profiles = new ProfileStore(db);
  await profiles.migrate();
  const activity = new ActivityLog(db, log);
  await activity.migrate();
  const downloads = new Downloads(db, log);
  await downloads.migrate();
  const pairings = new Pairings(settings.publicUrl, log, settings.clientIpHeader);
  const live = new LiveFeed();
  const releases = new Releases(settings.releasesRepo ?? 'AxAce67/CraftMCP', log);
  const relay = createRelay({
    publicUrl: settings.publicUrl,
    ...options,
    auth: cloudAuthenticator(identity, servers, projects, db),
    log,
    record: (call) => {
      activity.record(call);
      live.end(call);
    },
    started: (call) => live.start(call),
    routes: cloudRoutes({ settings, identity, servers, projects, activity, live, pairings, releases, downloads, notifier, profiles, db, log }),
    sockets: { '/pair': (ws, req) => pairings.accept(ws, req) },
  });
  notifier.watch(relay.registry);
  // Open dashboards update at once when a server connects, leaves or changes, and when approvals come and go.
  relay.registry.on('change', (owner?: string) => {
    if (owner) live.signal(owner, 'servers');
  });
  relay.registry.on('approval', (agent: Agent) => live.signal(agent.owner, 'approvals'));
  relay.registry.on('approval_closed', (agent: Agent) => live.signal(agent.owner, 'approvals'));
  // Keep each server's software, Minecraft and plugin version current, for the admin page.
  relay.registry.on('connected', (agent: Agent) => {
    servers.updateInfo(agent.owner, agent.info.name, agent.info).catch((e) => log(`server info not saved: ${e.message}`));
  });
  hooks.userDeleted = (userId) => {
    for (const agent of relay.registry.list(userId)) agent.close('the account was deleted');
    log(`account ${userId} deleted`);
  };
  return {
    relay,
    db,
    close: async () => {
      await relay.close();
      await db.end();
    },
  };
}
