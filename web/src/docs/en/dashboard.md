# Dashboard

The [dashboard]({{origin}}/dashboard) shows your servers, what the AI did and which AI apps are connected.

## Servers {#servers}

The servers you have connected, with whether they are online, their AI mode and the plugin version. Open a server to see its tabs: **Overview** (its state and [AI mode](/docs/levels#modes)), **Worlds**, **Activity**, **Tools** (whether each one runs, needs approval or is off) and **Settings** (rename, move to another project, remove). Removing a server disconnects it; run `/craftmcp pair` to connect it again.

## Live {#live}

**Activity**, and the **Activity** tab of each server, show at the top what the AI is doing right now: running tools with the time so far, and the last few that finished. The history below grows without reloading. While the AI is working, the server's page also says so next to its name.

## World backups {#worlds}

On a server's page you can back up its worlds now and put a world back from a backup. Putting a world back needs approval (you can answer right there, or in game) and happens the next time the server starts; until then nothing changes. See [Tools](/docs/tools#worlds).

## Projects {#projects}

Projects group servers, for example production and testing. Each AI app can be limited to some projects, so a test assistant cannot touch production.

- Create and rename projects under **Manage projects**.
- Move a server to another project from its page.
- Choose an app's projects when you allow it, or later under **AI apps**.

## Approvals {#approvals}

Actions waiting for an answer. Approve or deny them here, as in game. See [Levels and approvals](/docs/levels#approve).

## Activity {#activity}

What your AI apps did in the last 90 days: time, server, tool, app, result and time taken. Arguments and results are not stored on CraftMCP; the full record of each call is in the server's `plugins/CraftMCP/audit.log`.

## AI apps {#apps}

The MCP server URL to add to an AI client, and the AI clients that have signed in. Change which projects each app may use, or disconnect it. A disconnected app has to sign in again.

## Settings {#settings}

- **General**: your name, email address and language.
- **Notifications**: Discord and email, see [Notifications](/docs/notifications).
- **Security**: sign-in methods (passkeys, Discord, GitHub, Google) and signed-in devices.
- **Account**: deleting the account.
