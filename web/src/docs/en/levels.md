# Levels and approvals

You decide what the AI may do on each server. The AI cannot change this itself.

## Four modes {#modes}

Choose a mode for each server on its page in the [dashboard](/docs/dashboard). It applies at once.

| Mode | Look | Edit config files | Console commands | Dangerous actions |
|---|---|---|---|---|
| Look only (`read`) | ✓ | — | — | — |
| Ask first (`ask`) | ✓ | ✓ | Approval | Approval |
| Auto (`auto`) | ✓ | ✓ | ✓ | Approval |
| Full access (`full`) | ✓ | ✓ | ✓ | ✓ |

Servers start in Ask first.

### The highest mode {#max-mode}

The dashboard can choose up to `max-mode` in `plugins/CraftMCP/config.yml`, which is `full` at first, so all four modes can be chosen. Choosing Full access asks you to confirm and to prove it is you again, with a passkey or an email code, and an email goes to your account's address when it is turned on. For five minutes after proving it is you, confirming is enough, and changes in a row are told in one email. A stolen session alone cannot turn it on, and it cannot change without you noticing. To keep the dashboard from choosing Full access at all, set `max-mode` to `auto`.

```yaml title="plugins/CraftMCP/config.yml"
mode: ask        # used until you choose on the dashboard
max-mode: auto   # keeps the dashboard from choosing Full access
```

Then run `/craftmcp reload`. Configs from before 0.4.0 keep working: `allowed-levels: [read]` becomes Look only, `[read, modify]` Ask first, and a list with `command` Auto.

## What each action counts as {#levels}

| Level | What the AI may do |
|---|---|
| `read` | Look at the status, logs, players, plugins and config files |
| `modify` | Edit config files (a backup is made first), restore backups, back up worlds |
| `command` | Run console commands and schedule them |
| `dangerous` | Commands such as `op`, `stop` and `ban`, installing plugins, restoring worlds, and changing the config files that decide permissions and access |

## Which commands are dangerous {#dangerous}

The list is `commands.dangerous` in the config. It starts with commands that are hard to undo or that change who may do what: `op`, `deop`, `stop`, `restart`, `ban`, `kick`, `whitelist`, `fill`, `execute`, `gamerule`, permission plugins (`lp`, `luckperms`), WorldEdit, Multiverse, CoreProtect rollbacks and more. See [Configuration](/docs/config#commands) for the whole list.

Namespaced forms such as `minecraft:op` count too. An entry with two words, such as `co rollback`, matches that command with that first argument only, so `co lookup` is not affected.

## Files that need approval {#sensitive-files}

The files that decide who may do what, and how the server can be reached, count as dangerous even though they are config files: they wait for approval in every mode but Full access. They are `server.properties`, `permissions.yml`, `commands.yml`, `bukkit.yml`, `ops.json`, `whitelist.json`, `velocity.toml`, and the folders of LuckPerms, Essentials, GroupManager, Geyser, Floodgate and similar plugins. Restoring a backup of these files is the same.

Of the dangerous commands, `op`, `deop`, `stop`, `execute`, `function`, `sudo`, `lp`, `lpv` and a few more always wait for approval, even when the config's list leaves them out.

## Approving {#approve}

When the AI wants to do something that the mode says needs approval, it waits. Anyone with the `craftmcp.approve` permission (operators by default) sees this in game:

```
[CraftMCP] Claude wants to run /op Steve (#3, 90 s left)
[Approve] [Deny]
```

You can answer in three places:

- **In game**: click [Approve] or [Deny].
- **In the console**: `/craftmcp approve 3` or `/craftmcp deny 3`.
- **On the dashboard**: under Approvals. For a config file change, it also shows the lines that change (a diff), with passwords and other secrets still hidden.

No answer within `approval.timeout-seconds` (90 by default) means no. You can also be told about waiting approvals on Discord or by email: see [Notifications](/docs/notifications).

## What the AI can never do {#never}

- Open files outside the allowed folders, or follow links out of them.
- Read or write jars, worlds or CraftMCP's own settings with the file tools. Worlds are only read by `backup_world`, and jars only change through `install_plugin`, with approval.
- See secrets: passwords, tokens, keys and webhooks in config files are shown as `<hidden:N>` and kept as they are when the file is written.

Every call is written to `plugins/CraftMCP/audit.log`, and to the [dashboard](/docs/dashboard)'s activity list.
