#!/usr/bin/env node
import { tokenAuth } from './auth.js';
import { loadConfig } from './config.js';
import { VERSION } from './mcp.js';
import { createRelay } from './relay.js';

const args = process.argv.slice(2);
const stdio = args.includes('--stdio');
const configFile = args.find((a) => a.startsWith('--config='))?.slice('--config='.length) ?? 'craftmcp-relay.json';
// In stdio mode stdout belongs to MCP, so everything else goes to stderr.
const log = (msg: string) => console.error(`[craftmcp] ${msg}`);

const { config, created } = loadConfig(configFile, process.env);
const relay = createRelay({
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

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.on(signal, () => {
    relay.close().finally(() => process.exit(0));
  });
}
