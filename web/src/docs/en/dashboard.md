# Dashboard

The [dashboard]({{origin}}/dashboard) shows your servers, what the AI did and which AI apps are connected.

## Servers {#servers}

Each paired server, whether it is online, its version and the tools it offers. Open a server to rename it or remove it. Removing a server disconnects it; pair it again with `/craftmcp pair`.

## Live {#live}

The overview and each server page show what the AI is doing right now: each tool call while it runs, with how long it has taken, and the last few that finished. Nothing but the tool's name, the server and the app is shown.

## World backups {#worlds}

On a server's page you can back up its worlds now and put a world back from a backup. Putting a world back needs approval (you can answer right there, or in game) and happens the next time the server starts; until then nothing changes. See [Tools](/docs/tools#worlds).

## Projects {#projects}

Projects group servers, for example production and testing. Each AI app can be limited to some projects, so a test assistant cannot touch production.

- Create and rename projects under **Manage projects**.
- Move a server to another project from its page.
- Choose an app's projects when you allow it, or later under **AI apps**.

## Approvals {#approvals}

Dangerous actions waiting for an answer. Approve or deny them here, as in game. See [Levels and approvals](/docs/levels#approve).

## Activity {#activity}

What your AI apps did in the last 90 days: time, server, tool, app, result and time taken. Arguments and results are not stored on CraftMCP; the full record of each call is in the server's `plugins/CraftMCP/audit.log`.

## AI apps {#apps}

The AI clients you signed in with. You can change which projects each app may use, or disconnect it. A disconnected app has to sign in again.

## Settings {#settings}

- **General**: your name, email address and language.
- **Notifications**: Discord and email, see [Notifications](/docs/notifications).
- **Security**: sign-in methods (passkeys, Discord, GitHub, Google) and signed-in devices.
- **Account**: deleting the account.
