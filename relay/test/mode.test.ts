import { afterEach, expect, it } from 'vitest';
import WebSocket from 'ws';
import { createRelay, type Relay } from '../src/relay.js';
import { tokenAuth } from '../src/auth.js';

let relay: Relay | undefined;
afterEach(async () => {
  await relay?.close();
});

/** A relay whose one server has `chosen` as its dashboard mode, and a fake plugin with `maxMode`. */
async function connect(chosen: string | null, hello: Record<string, unknown>) {
  const base = tokenAuth('client-token-0123456789', 'agent-token-0123456789');
  relay = createRelay({ host: '127.0.0.1', port: 0, timeoutMs: 1500, log: () => {},
    auth: { ...base, agent: async () => ({ owner: 'self', name: 'paper', mode: chosen }) } });
  const port = await relay.listen();
  const ws = new WebSocket(`ws://127.0.0.1:${port}/agent`);
  const messages: Record<string, unknown>[] = [];
  ws.on('message', (d) => messages.push(JSON.parse(d.toString())));
  await new Promise((r) => ws.once('open', r));
  ws.send(JSON.stringify({ type: 'hello', protocol: 1, server: { name: 'x', platform: 'paper', version: '1', plugin: '0.4.0', ...hello }, tools: [] }));
  await expect.poll(() => messages.some((m) => m.type === 'hello_ok')).toBe(true);
  return { ws, messages, agent: () => relay!.registry.get('self', 'paper')! };
}

it('sends the dashboard mode with hello_ok, and keeps it under the plugin max', async () => {
  const { ws, messages, agent } = await connect('full', { mode: 'ask', maxMode: 'auto' });
  expect(messages.find((m) => m.type === 'hello_ok')?.mode).toBe('full');
  expect(agent().info.mode).toBe('auto');
  agent().setMode('read');
  await expect.poll(() => messages.some((m) => m.type === 'mode' && m.mode === 'read')).toBe(true);
  ws.send(JSON.stringify({ type: 'mode_ok', mode: 'read', maxMode: 'auto' }));
  await expect.poll(() => agent().info.mode).toBe('read');
  ws.close();
});

it('leaves older plugins and servers without a chosen mode alone', async () => {
  const { ws, messages, agent } = await connect(null, { allowed: ['read', 'modify'] });
  expect(messages.find((m) => m.type === 'hello_ok')?.mode).toBeUndefined();
  expect(agent().info.mode).toBeUndefined();
  expect(agent().info.allowed).toEqual(['read', 'modify']);
  ws.close();
});
