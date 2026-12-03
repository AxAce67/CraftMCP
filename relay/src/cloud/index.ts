import pg from 'pg';
import { getMigrations } from 'better-auth/db/migration';
import { createRelay, type Relay } from '../relay.js';
import { cloudAuthenticator, createIdentity } from './identity.js';
import { Pairings } from './pairing.js';
import { cloudRoutes } from './routes.js';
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
  const identity = createIdentity(settings, db, log);
  const { runMigrations } = await getMigrations(identity.auth.options);
  await runMigrations();
  const servers = new ServerStore(db);
  await servers.migrate();
  const pairings = new Pairings(settings.publicUrl, log, settings.clientIpHeader);
  const relay = createRelay({
    ...options,
    auth: cloudAuthenticator(identity, servers),
    log,
    routes: cloudRoutes({ settings, identity, servers, pairings, log }),
    sockets: { '/pair': (ws, req) => pairings.accept(ws, req) },
  });
  return {
    relay,
    db,
    close: async () => {
      await relay.close();
      await db.end();
    },
  };
}
