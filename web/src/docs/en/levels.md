# Levels and approvals

You decide what the AI may do on each server. The AI cannot change this itself.

## The four levels {#levels}

| Level | What the AI may do |
|---|---|
| `read` | Look at the status, logs, players, plugins and config files |
| `modify` | Edit config files (a backup is made first), restore backups, back up worlds |
| `command` | Run console commands and schedule them |
| `dangerous` | Commands such as `op`, `stop` and `ban`, and installing plugins. Always waits for approval |

Set them with `allowed-levels` in `plugins/CraftMCP/config.yml`:

```yaml title="plugins/CraftMCP/config.yml"
allowed-levels: [read, modify, command]
```

Then run `/craftmcp reload`. The default is `[read, modify]`.

> `dangerous` only works together with `command`: the dangerous commands are console commands.

## Which commands are dangerous {#dangerous}

The list is `commands.dangerous` in the config. It starts with commands that are hard to undo or that change who may do what: `op`, `deop`, `stop`, `restart`, `ban`, `kick`, `whitelist`, `fill`, `execute`, `gamerule`, permission plugins (`lp`, `luckperms`), WorldEdit, Multiverse, CoreProtect rollbacks and more. See [Configuration](/docs/config#commands) for the whole list.

Namespaced forms such as `minecraft:op` count too. An entry with two words, such as `co rollback`, matches that command with that first argument only, so `co lookup` is not affected.

## Approving {#approve}

When the AI wants to run something dangerous, it waits. Anyone with the `craftmcp.approve` permission (operators by default) sees this in game:

```
[CraftMCP] Claude wants to run /op Steve (#3, 90 s left)
[Approve] [Deny]
```

You can answer in three places:

- **In game**: click [Approve] or [Deny].
- **In the console**: `/craftmcp approve 3` or `/craftmcp deny 3`.
- **On the dashboard**: under Approvals.

No answer within `approval.timeout-seconds` (90 by default) means no. You can also be told about waiting approvals on Discord or by email: see [Notifications](/docs/notifications).

## What the AI can never do {#never}

- Open files outside the allowed folders, or follow links out of them.
- Read or write jars, worlds or CraftMCP's own settings with the file tools. Worlds are only read by `backup_world`, and jars only change through `install_plugin`, with approval.
- See secrets: passwords, tokens, keys and webhooks in config files are shown as `<hidden:N>` and kept as they are when the file is written.

Every call is written to `plugins/CraftMCP/audit.log`, and to the [dashboard](/docs/dashboard)'s activity list.
