#!/usr/bin/env node
import { tokenAuth } from './auth.js';
import { loadConfig } from './config.js';
import { VERSION } from './mcp.js';
import { createRelay, type Relay } from './relay.js';

const args = process.argv.slice(2);
const stdio = args.includes('--stdio');
const cloud = args.includes('--cloud') || process.env.CRAFTMCP_MODE === 'cloud';
const configFile = args.find((a) => a.startsWith('--config='))?.slice('--config='.length) ?? 'craftmcp-relay.json';
// In stdio mode stdout belongs to MCP, so everything else goes to stderr.
const log = (msg: string) => console.error(`[craftmcp] ${msg}`);

let relay: Relay;
if (cloud) {
  const { cloudSettings } = await import('./cloud/settings.js');
  const { startCloud } = await import('./cloud/index.js');
  const settings = cloudSettings(process.env);
  const { startErrorTracking } = await import('./cloud/errorTracking.js');
  await startErrorTracking(settings.sentryDsn);
  const started = await startCloud(settings, {
    host: process.env.CRAFTMCP_HOST ?? '0.0.0.0',
    port: Number(process.env.CRAFTMCP_PORT ?? 8787),
    timeoutMs: Number(process.env.CRAFTMCP_TIMEOUT_MS ?? 120_000),
  }, log);
  relay = started.relay;
  const port = await relay.listen();
  log(`CraftMCP relay ${VERSION} (cloud) on port ${port}, public URL ${settings.publicUrl}`);
} else {
  const { config, created } = loadConfig(configFile, process.env);
  relay = createRelay({
    host: config.host,
    port: config.port,
    timeoutMs: config.timeoutMs,
    auth: tokenAuth(config.clientToken, config.agentToken),
    log,
    mcpOverHttp: !stdio,
  });
  const port = await relay.listen();
  log(`CraftMCP relay ${VERSION} on ${config.host}:${port}`);
  if (created) {
    log(`Created ${configFile} with new tokens. Keep it private.`);
    log(`  Plugin config:  relay.url: ws://${config.host}:${port}/agent   relay.token: ${config.agentToken}`);
    if (!stdio) log(`  AI client:      http://${config.host}:${port}/mcp  with header  Authorization: Bearer ${config.clientToken}`);
  }
  if (stdio) {
    relay.serveStdio('self');
    log('MCP on stdio');
  } else {
    log(`MCP endpoint: http://${config.host}:${port}/mcp`);
  }
}

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    relay.close(30_000).finally(() => process.exit(0));
  });
}
