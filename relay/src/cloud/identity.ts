import { betterAuth } from 'better-auth';
import { emailOTP, jwt } from 'better-auth/plugins';
import { passkey } from '@better-auth/passkey';
import { mcp, requireMcpAuth } from '@better-auth/mcp';
import { cimd } from '@better-auth/cimd';
import { fetchClientMetadataResource } from '@better-auth/cimd/node';
import nodemailer from 'nodemailer';
import type { Pool } from 'pg';
import { bearer, type Authenticator } from '../auth.js';
import type { ProjectStore } from './projects.js';
import type { ServerStore } from './servers.js';
import type { CloudSettings } from './settings.js';

/**
 * Accounts (Discord or an emailed code), browser sessions, and the OAuth 2.1 authorization server that MCP
 * clients use: dynamic client registration for 2025-era clients, Client ID Metadata Documents for current ones.
 */
export interface IdentityHooks {
  /** After an account is deleted (its servers and activity are deleted with it). */
  userDeleted?: (userId: string) => void;
}

export function createIdentity(settings: CloudSettings, db: Pool, log: (m: string) => void, hooks: IdentityHooks = {}) {
  const mailer = settings.smtpUrl ? nodemailer.createTransport(settings.smtpUrl) : null;
  const resource = `${settings.publicUrl}/mcp`;

  const auth = betterAuth({
    appName: 'CraftMCP',
    baseURL: settings.publicUrl,
    basePath: '/api/auth',
    secret: settings.secret,
    database: db,
    trustedOrigins: [settings.publicUrl],
    socialProviders: {
      ...(settings.discord ? { discord: settings.discord } : {}),
      ...(settings.github ? { github: settings.github } : {}),
      ...(settings.google ? { google: { ...settings.google, prompt: 'select_account' as const } } : {}),
    },
    session: { expiresIn: 60 * 60 * 24 * 30 },
    user: {
      deleteUser: {
        enabled: true,
        afterDelete: async (user) => hooks.userDeleted?.(user.id),
      },
    },
    // Changing the email address (with codes to both the old and the new address) tells the old address too.
    databaseHooks: {
      user: {
        update: {
          after: async (user, ctx) => {
            const before = ctx?.context.session?.user.email;
            if (!before || !user.email || before.toLowerCase() === user.email.toLowerCase()) return;
            const ja = mailLanguage(ctx?.headers ?? ctx?.request?.headers) === 'ja';
            await mail(before, ja ? 'CraftMCP のメールアドレスが変わりました' : 'Your CraftMCP email address was changed',
              ja
                ? `CraftMCP アカウントのメールアドレスが ${before} から ${user.email} に変わりました。これからのサインインのコードと通知は、新しいアドレスに届きます。\n\n心当たりがなければ、${settings.publicUrl}/dashboard/settings を確かめてください。\n`
                : `The email address of your CraftMCP account was changed from ${before} to ${user.email}. Sign-in codes and notifications now go to the new address.\n\nIf this was not you, check ${settings.publicUrl}/dashboard/settings.\n`,
            ).catch((e) => log(`could not tell ${before} about the email change: ${(e as Error).message}`));
            log(`user ${user.id} changed their email address`);
          },
        },
      },
    },
    // Signing in with Discord, GitHub, Google or an email code of the same verified address is one account. An account
    // connected in the settings (signed in, and allowed on the provider) may have another address.
    account: {
      accountLinking: { enabled: true, trustedProviders: ['discord', 'github', 'google', 'email-otp'], allowDifferentEmails: true },
    },
    advanced: {
      cookiePrefix: 'craftmcp',
      ...(settings.clientIpHeader ? { ipAddress: { ipAddressHeaders: [settings.clientIpHeader] } } : {}),
    },
    plugins: [
      emailOTP({
        otpLength: 6,
        expiresIn: 600,
        // Changing the address needs a code from the current address and one from the new address.
        changeEmail: { enabled: true, verifyCurrentEmail: true },
        async sendVerificationOTP({ email, otp, type }, ctx) {
          const ja = mailLanguage(ctx?.headers ?? ctx?.request?.headers) === 'ja';
          const purpose = type === 'change-email' ? 'new-address' : type === 'email-verification' ? 'confirm' : 'sign-in';
          if (!mailer) {
            log(`${purpose === 'sign-in' ? 'sign-in' : purpose} code for ${email}: ${otp} (${ja ? 'ja' : 'en'}; no SMTP_URL set, development only)`);
            return;
          }
          const text = {
            'sign-in': ja
              ? [`CraftMCP のサインインコード: ${otp}`, `CraftMCP のサインインコードは ${otp} です。10 分で使えなくなります。`]
              : [`CraftMCP sign-in code: ${otp}`, `Your CraftMCP sign-in code is ${otp}. It expires in 10 minutes.`],
            confirm: ja
              ? [`CraftMCP の確認コード: ${otp}`, `メールアドレスを変えるための確認コードは ${otp} です。10 分で使えなくなります。`]
              : [`CraftMCP confirmation code: ${otp}`, `Your code to change your email address is ${otp}. It expires in 10 minutes.`],
            'new-address': ja
              ? [`CraftMCP の新しいアドレスの確認: ${otp}`, `このアドレスを CraftMCP アカウントで使うための確認コードは ${otp} です。10 分で使えなくなります。`]
              : [`Confirm your new CraftMCP address: ${otp}`, `Your code to use this address for your CraftMCP account is ${otp}. It expires in 10 minutes.`],
          }[purpose];
          await mailer.sendMail({
            from: settings.mailFrom,
            to: email,
            subject: text[0],
            text: `${text[1]}\n\n${ja ? '心当たりがなければ、このメールは無視してください。' : 'If you did not ask for this, ignore this email.'}\n`,
          });
        },
      }),
      // Passkeys are added in the settings once signed in, then sign in without a code.
      passkey({
        rpID: new URL(settings.publicUrl).hostname,
        rpName: 'CraftMCP',
        origin: settings.publicUrl,
        authenticatorSelection: { residentKey: 'required', userVerification: 'preferred' },
      }),
      jwt(),
      mcp({
        loginPage: '/login',
        consentPage: '/consent',
        resource,
        allowDynamicClientRegistration: true,
        allowUnauthenticatedClientRegistration: true,
        // Desktop clients (Claude Code, Cursor, …) register http://localhost callbacks without saying they are native.
        clientRegistrationDefaultApplicationType: 'infer',
      }),
      cimd({ fetchClientMetadataResource, metadataProfile: 'mcp-2026-07-28' }),
    ],
  });
  const resourceMetadata = `${settings.publicUrl}/.well-known/oauth-protected-resource/mcp`;
  /** Sends a plain-text email; without SMTP it only logs that it would have. */
  const mail = async (to: string, subject: string, text: string) => {
    if (!mailer) {
      log(`mail to ${to}: ${subject} (no SMTP_URL set, development only)`);
      return;
    }
    await mailer.sendMail({ from: settings.mailFrom, to, subject, text });
  };
  return { auth, resource, resourceMetadata, mail };
}

/** The language the website is shown in (sent with the request), else the browser's first choice. */
export function mailLanguage(headers: Headers | undefined): 'ja' | 'en' {
  const chosen = headers?.get('x-craftmcp-lang')?.toLowerCase();
  if (chosen === 'ja' || chosen === 'en') return chosen;
  return headers?.get('accept-language')?.trim().toLowerCase().startsWith('ja') ? 'ja' : 'en';
}

export type Identity = ReturnType<typeof createIdentity>;

/** MCP clients sign in with OAuth; server plugins use the token they got when paired. */
export function cloudAuthenticator(identity: Identity, servers: ServerStore, projects: ProjectStore, db: Pool): Authenticator {
  return {
    mcp: (serve) =>
      requireMcpAuth(identity.auth, async (request, claims) => {
        const owner = typeof claims.sub === 'string' ? claims.sub : '';
        const clientId = String(claims.azp ?? claims.client_id ?? 'oauth');
        // Access tokens are signed and live for a while; a revoked app must stop working at once.
        const consent = await db.query(
          `select o.name from "oauthConsent" c left join "oauthClient" o on o."clientId" = c."clientId"
            where c."userId" = $1 and c."clientId" = $2 limit 1`, [owner, clientId]);
        if (consent.rowCount === 0) {
          return new Response(JSON.stringify({ error: 'invalid_token', error_description: 'access was revoked' }), {
            status: 401,
            headers: { 'content-type': 'application/json',
              'www-authenticate': `Bearer error="invalid_token", resource_metadata="${identity.resourceMetadata}"` },
          });
        }
        // Which servers this app may use (by project), looked up on every request so changes apply at once.
        const scope = await projects.visible(owner, clientId);
        return serve(request, { owner, clientId, token: bearer(request.headers.get('authorization')) ?? '', scope,
          clientName: consent.rows[0]?.name || undefined });
      }, { resource: identity.resource }),
    async agent(req) {
      const token = bearer(req.headers.authorization);
      if (!token?.startsWith('cmcp_')) return null;
      const server = await servers.byToken(token);
      return server ? { owner: server.ownerId, name: server.name } : null;
    },
  };
}
