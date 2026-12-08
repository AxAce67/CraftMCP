# Troubleshooting

## The server does not connect {#connect}

Run `/craftmcp status`. If it says disconnected, it also shows the last error.

- **No token**: run `/craftmcp pair` and finish it in the browser.
- **The token was rejected**: the server was removed on the dashboard, or the token was changed. Pair it again.
- **Cannot reach the relay**: the server needs to make outgoing connections to `craftmcp.aki.sh` on port 443. Check the host's firewall. Many hosting companies allow this by default.

After changing `config.yml`, run `/craftmcp reload`.

## Pairing fails {#pair}

- The code is valid for 10 minutes. Run `/craftmcp pair` again for a new one.
- Only one pairing can run at a time on a server. Wait for the first one to finish or expire.
- `relay.url` must be set in the config. The default is the hosted relay.

## The AI does not see my server {#not-seen}

- Check that the server is online on the [dashboard](/docs/dashboard).
- The AI app may be limited to some [projects](/docs/dashboard#projects). Check under **AI apps**.
- Some clients only load the tool list when they start. Restart the client, or start a new conversation.

## The AI says it is not allowed {#not-allowed}

The server's mode does not allow it. Choose another mode on the server's page in the dashboard. A mode above the server's `max-mode` can be chosen once you raise `max-mode` in `plugins/CraftMCP/config.yml` and run `/craftmcp reload`. See [Levels and approvals](/docs/levels#modes).

If the AI says a file is outside the allowed paths, add it to `files.allowed` (see [Configuration](/docs/config#files)). Jars, worlds and CraftMCP's own folder can never be opened.

## Approvals do not appear {#approvals}

- Only players with `craftmcp.approve` see them. Operators have it by default; on Velocity, give it with a permission plugin.
- If nobody with the permission is online, answer in the console or on the dashboard, or set up [notifications](/docs/notifications).
- An approval expires after `approval.timeout-seconds` (90 s), and the action is not run.

## A change broke something {#undo}

Every file change is backed up first. Ask the AI to "undo the last change to server.properties", or look in `plugins/CraftMCP/backups/`. A plugin replaced by `install_plugin` is in `plugins/CraftMCP/old-jars/`.

## Still stuck {#help}

[Report an issue on GitHub](https://github.com/AxAce67/CraftMCP/issues) with the output of `/craftmcp status` and the relevant lines of the server log. Do not include your `relay.token`.
