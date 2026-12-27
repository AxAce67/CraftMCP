/** Calls to the relay: our JSON API (/api/v1) and Better Auth (/api/auth). Same origin, cookies included. */
import type { Lang } from './i18n';

export class ApiError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const res = await fetch(path, {
    credentials: 'same-origin',
    ...init,
    headers: { ...(init.body ? { 'content-type': 'application/json' } : {}), ...init.headers },
  });
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(res.status, body.message || body.error || res.statusText);
  return body as T;
}

const json = (method: string, body?: unknown): RequestInit => ({ method, body: JSON.stringify(body ?? {}) });

export interface Me {
  id: string;
  email: string;
  name: string;
  image: string | null;
  createdAt: string;
  providers: string[];
  discordAvailable: boolean;
  /** Sign-in providers this site offers. */
  social: Social[];
  /** Agreed to the current terms; otherwise the first-time setup comes first. */
  onboarded: boolean;
  termsAcceptedAt: string | null;
  mcpUrl: string;
  /** Sees the site's own numbers (CRAFTMCP_ADMIN_EMAILS). */
  admin: boolean;
}

export type StatusState = 'up' | 'degraded' | 'down' | 'maintenance' | 'unknown';
export interface StatusDay { ts: number; up: number; degraded: number; down: number; maintenance: number }
export interface StatusReport {
  overall: StatusState;
  components: { id: string; state: StatusState; uptime: number | null; days: StatusDay[] }[];
  days: number;
  checkedAt: string;
  source: string;
}

export interface AdminGroup { key: string; count: number; connected?: number }

/** The site's own numbers, for its admins. */
export interface AdminOverview {
  days: number;
  accounts: { total: number; new: number; daily: { day: string; count: number }[] };
  servers: { paired: number; active: number; connected: number; software: AdminGroup[]; minecraft: AdminGroup[]; plugin: AdminGroup[] };
  ai: {
    calls: number;
    failed: number;
    accounts: number;
    daily: { day: string; count: number; failed: number }[];
    tools: { key: string; count: number; failed: number; ms: number }[];
    clients: AdminGroup[];
    apps: AdminGroup[];
  };
  downloads: {
    days: number;
    total: number;
    allTime: number;
    daily: { day: string; count: number }[];
    files: { file: string; count: number; page: number; link: number }[];
    github: { total: number; latest: { version: string; total: number } | null };
    modrinth: number | null;
  };
}

export type Social = 'discord' | 'github' | 'google';

export type Kind = 'paper' | 'velocity' | 'fabric' | 'neoforge';

export interface ReleaseFile {
  kind: Kind;
  /** For the mods, the Minecraft version the jar is for; newest first within a kind. */
  minecraft: string | null;
  /** Every Minecraft version the jar runs on, oldest first. */
  runsOn: string[] | null;
  name: string;
  size: number;
  url: string;
  sha256: string | null;
}

export interface Release {
  version: string;
  date: string;
  notes: string;
  url: string;
  prerelease: boolean;
  files: ReleaseFile[];
}

export interface Passkey {
  id: string;
  name?: string | null;
  createdAt: string;
  deviceType?: string;
  backedUp?: boolean;
}

export const MODES = ['read', 'ask', 'auto', 'full'] as const;
export type Mode = (typeof MODES)[number];

export interface Server {
  id: string;
  projectId: string;
  name: string;
  platform: string;
  version: string;
  plugin: string | null;
  online: boolean;
  allowed: string[];
  /** The mode in effect, the highest the dashboard may choose, and the one chosen (plugins from 0.4.0). */
  mode: Mode | null;
  maxMode: Mode | null;
  chosenMode: Mode | null;
  /** A newer CraftMCP release, and whether the plugin can install it itself. */
  update: string | null;
  canUpdate: boolean;
  tools: number | null;
  createdAt: string;
  lastSeen: string | null;
}

export interface ServerDetail extends Server {
  toolList: { name: string; description: string; level: string }[];
}

export interface Activity {
  id: string;
  server: string;
  tool: string;
  client: string;
  clientId: string;
  ok: boolean;
  ms: number;
  at: string;
}

export interface App {
  id: string;
  clientId: string;
  name: string;
  uri: string | null;
  icon: string | null;
  createdAt: string;
  lastUsed: string | null;
  /** null: every project. */
  projects: string[] | null;
}

export interface Session {
  id: string;
  userAgent: string;
  ip: string;
  createdAt: string;
  lastActive: string;
  current: boolean;
}

export interface Approval {
  server: string;
  id: string;
  client: string;
  tool: string;
  summary: string;
  expiresAt: number;
  openedAt: number;
  /** A diff of the file it would change (secrets hidden). */
  preview?: string;
}

export interface Notifications {
  lang: Lang;
  discord: { approvals: boolean; offline: boolean };
  email: { approvals: boolean; offline: boolean };
  discordWebhook: boolean;
  discordWebhookHint: string | null;
}

export interface Project {
  id: string;
  name: string;
  createdAt: string;
  servers: number;
}

export const api = {
  me: () => request<Me>('/api/v1/me'),
  /** Until when full access can be turned on without signing in again (null: sign in again first). */
  sessionFresh: () => request<{ until: string | null }>('/api/v1/session/fresh'),
  status: () => request<StatusReport>('/api/v1/status'),
  adminOverview: (days: number) => request<AdminOverview>(`/api/v1/admin/overview?days=${days}`),
  servers: () => request<Server[]>('/api/v1/servers'),
  server: (id: string) => request<ServerDetail>(`/api/v1/servers/${encodeURIComponent(id)}`),
  // The email about full access is written in the language the site is shown in.
  setServerMode: (id: string, mode: Mode | null) => request<Server>(`/api/v1/servers/${encodeURIComponent(id)}`, {
    ...json('PATCH', { mode }), headers: { 'x-craftmcp-lang': document.documentElement.lang || 'en' },
  }),
  renameServer: (id: string, name: string) => request<Server>(`/api/v1/servers/${encodeURIComponent(id)}`, json('PATCH', { name })),
  moveServer: (id: string, projectId: string) => request<Server>(`/api/v1/servers/${encodeURIComponent(id)}`, json('PATCH', { projectId })),
  removeServer: (id: string) => request<void>(`/api/v1/servers/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  activity: (q: { server?: string; project?: string; before?: string; limit?: number } = {}) => {
    const p = new URLSearchParams();
    if (q.server) p.set('server', q.server);
    if (q.project) p.set('project', q.project);
    if (q.before) p.set('before', q.before);
    if (q.limit) p.set('limit', String(q.limit));
    return request<Activity[]>(`/api/v1/activity?${p}`);
  },
  apps: () => request<App[]>('/api/v1/apps'),
  releases: () => request<{ releases: Release[] }>('/api/v1/releases'),
  signInMethods: () => request<{ social: Social[]; passkey: boolean; email: boolean }>('/api/v1/sign-in-methods'),
  onboarding: (body: { acceptTerms: true; project?: string }) => request<{ ok: true; project: Project | null }>('/api/v1/onboarding', json('POST', body)),
  approvals: () => request<Approval[]>('/api/v1/approvals'),
  answerApproval: (server: string, id: string, approve: boolean) => request('/api/v1/approvals/answer', json('POST', { server, id, approve })),
  /** World backup tools of one server, run the same way the AI runs them (levels and approvals apply). */
  worlds: (serverId: string, tool: 'list_world_backups' | 'backup_world' | 'restore_world' | 'cancel_world_restore' | 'update_craftmcp', args: Record<string, string | number> = {}) =>
    request<{ ok: boolean; text: string }>(`/api/v1/servers/${encodeURIComponent(serverId)}/worlds`, json('POST', { tool, args })),
  notifications: () => request<Notifications>('/api/v1/notifications'),
  saveNotifications: (n: Partial<Omit<Notifications, 'discordWebhook' | 'discordWebhookHint'>> & { discordWebhook?: string | null }) =>
    request<Notifications>('/api/v1/notifications', json('PUT', n)),
  testNotification: (channel: 'discord' | 'email') => request('/api/v1/notifications/test', json('POST', { channel })),
  sessions: () => request<Session[]>('/api/v1/sessions'),
  signOutSession: (id: string) => request<void>(`/api/v1/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  signOutOthers: () => request<{ signedOut: number }>('/api/v1/sessions/sign-out-others', json('POST')),
  revokeApp: (id: string) => request<void>(`/api/v1/apps/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  pairInfo: (code: string) => request<{ code: string; name: string; platform: string; version: string }>(`/api/v1/pair/${encodeURIComponent(code)}`),
  pair: (code: string, project: { projectId?: string; newProject?: string } = {}, name?: string) =>
    request<{ id: string; name: string; projectId: string }>('/api/v1/pair', json('POST', { code, ...project, ...(name ? { name } : {}) })),
  projects: () => request<Project[]>('/api/v1/projects'),
  createProject: (name: string) => request<Project>('/api/v1/projects', json('POST', { name })),
  renameProject: (id: string, name: string) => request<Project>(`/api/v1/projects/${encodeURIComponent(id)}`, json('PATCH', { name })),
  removeProject: (id: string) => request<void>(`/api/v1/projects/${encodeURIComponent(id)}`, { method: 'DELETE' }),
  setAccess: (clientId: string, projects: string[] | null) =>
    request<{ projects: string[] | null }>(`/api/v1/access/${encodeURIComponent(clientId)}`, json('PUT', { projects })),
  oauthClient: (clientId: string) =>
    request<{ clientId: string; name: string; uri: string | null; icon: string | null }>(`/api/v1/oauth-client?client_id=${encodeURIComponent(clientId)}`),

  auth: {
    // The email is written in the language the site is shown in.
    sendCode: (email: string) => request('/api/auth/email-otp/send-verification-otp', {
      ...json('POST', { email, type: 'sign-in' }), headers: { 'x-craftmcp-lang': document.documentElement.lang || 'en' },
    }),
    signInWithCode: (email: string, otp: string) => request('/api/auth/sign-in/email-otp', json('POST', { email, otp })),
    social: (provider: Social, callbackURL: string) => request<{ url: string }>('/api/auth/sign-in/social', json('POST', { provider, callbackURL })),
    linkSocial: (provider: Social, callbackURL: string) => request<{ url: string }>('/api/auth/link-social', json('POST', { provider, callbackURL })),
    passkeys: () => request<Passkey[]>('/api/auth/passkey/list-user-passkeys'),
    passkeyRegisterOptions: () => request<Record<string, unknown>>('/api/auth/passkey/generate-register-options'),
    passkeyRegister: (response: unknown, name: string) => request<Passkey>('/api/auth/passkey/verify-registration', json('POST', { response, name })),
    passkeyAuthOptions: () => request<Record<string, unknown>>('/api/auth/passkey/generate-authenticate-options'),
    passkeySignIn: (response: unknown) => request('/api/auth/passkey/verify-authentication', json('POST', { response })),
    renamePasskey: (id: string, name: string) => request('/api/auth/passkey/update-passkey', json('POST', { id, name })),
    deletePasskey: (id: string) => request('/api/auth/passkey/delete-passkey', json('POST', { id })),
    unlink: (providerId: string) => request('/api/auth/unlink-account', json('POST', { providerId })),
    signOut: () => request('/api/auth/sign-out', json('POST')),
    // Changing the address: a code to the current address, then one to the new address.
    sendCurrentCode: (email: string) => request('/api/auth/email-otp/send-verification-otp', {
      ...json('POST', { email, type: 'email-verification' }), headers: { 'x-craftmcp-lang': document.documentElement.lang || 'en' },
    }),
    requestEmailChange: (newEmail: string, otp: string) => request('/api/auth/email-otp/request-email-change', {
      ...json('POST', { newEmail, otp }), headers: { 'x-craftmcp-lang': document.documentElement.lang || 'en' },
    }),
    changeEmail: (newEmail: string, otp: string) => request('/api/auth/email-otp/change-email', {
      ...json('POST', { newEmail, otp }), headers: { 'x-craftmcp-lang': document.documentElement.lang || 'en' },
    }),
    updateName: (name: string) => request('/api/auth/update-user', json('POST', { name })),
    deleteUser: () => request('/api/auth/delete-user', json('POST')),
    consent: (accept: boolean, oauthQuery: string) =>
      request<{ url?: string; redirect_uri?: string; redirectURI?: string }>('/api/auth/oauth2/consent', json('POST', { accept, oauth_query: oauthQuery })),
  },
};

/** Only same-site paths, so a link cannot send people elsewhere after signing in. */
export function safeNext(next: string | null, fallback = '/dashboard'): string {
  return next && next.startsWith('/') && !next.startsWith('//') && !next.startsWith('/\\') ? next : fallback;
}

/** A tool call as it starts or ends, from /api/v1/live. */
export type LiveEvent =
  | { kind: 'start'; id: string; server: string; tool: string; client: string; at: number }
  | { kind: 'end'; id: string; server: string; tool: string; client: string; ok: boolean; ms: number; at: number };
/** Something changed and should be read again. */
export type LiveSignal = { kind: 'signal'; what: 'servers' | 'approvals' };
