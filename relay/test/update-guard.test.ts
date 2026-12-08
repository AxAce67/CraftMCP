import { expect, it } from 'vitest';
import type { WebSocket } from 'ws';
import { Agent, type ServerInfo } from '../src/agents.js';

const agent = (plugin: string, sent: string[]) => new Agent('a', { name: 's', platform: 'paper', version: '1', plugin } as ServerInfo, [],
  { send: (m: string) => sent.push(m) } as unknown as WebSocket);

it('does not let a CraftMCP with the broken update_craftmcp update itself', async () => {
  const sent: string[] = [];
  const r = await agent('0.4.2', sent).call('update_craftmcp', {}, 'Dashboard', 1000);
  expect(r.isError).toBe(true);
  expect(sent).toEqual([]);
  // Only looking still works, and fixed versions are asked as usual.
  void agent('0.4.2', sent).call('update_craftmcp', { check: true }, 'Dashboard', 10);
  void agent('0.4.3', sent).call('update_craftmcp', {}, 'Dashboard', 10);
  expect(sent).toHaveLength(2);
});
