package sh.aki.craftmcp.paper;

import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.event.ClickEvent;
import org.bukkit.Bukkit;
import org.bukkit.command.Command;
import org.bukkit.command.CommandSender;
import org.bukkit.command.PluginCommand;
import org.bukkit.command.TabExecutor;
import org.bukkit.plugin.java.JavaPlugin;
import sh.aki.craftmcp.common.AuditLog;
import sh.aki.craftmcp.common.CommandPolicy;
import sh.aki.craftmcp.common.Guard;
import sh.aki.craftmcp.common.Messages;
import sh.aki.craftmcp.common.Settings;
import sh.aki.craftmcp.common.Pairing;
import sh.aki.craftmcp.common.PathPolicy;
import sh.aki.craftmcp.common.RelayClient;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.common.tools.Backups;
import sh.aki.craftmcp.common.tools.FileTools;
import sh.aki.craftmcp.common.CraftShelf;
import sh.aki.craftmcp.common.Modrinth;
import sh.aki.craftmcp.common.tools.InstallPluginTool;
import sh.aki.craftmcp.common.tools.LogsTool;
import sh.aki.craftmcp.common.tools.PermissionsTool;
import sh.aki.craftmcp.common.tools.ScheduleTools;
import sh.aki.craftmcp.common.tools.PluginUpdatesTool;
import sh.aki.craftmcp.common.tools.SearchLogsTool;
import sh.aki.craftmcp.paper.tools.AccessListsTool;
import sh.aki.craftmcp.paper.tools.BlockHistoryTool;
import sh.aki.craftmcp.paper.tools.InventoryTool;
import sh.aki.craftmcp.paper.tools.ProfileTool;
import sh.aki.craftmcp.common.tools.WorldBackupTools;
import sh.aki.craftmcp.paper.bstats.Metrics;
import sh.aki.craftmcp.paper.tools.PaperWorldBackups;
import sh.aki.craftmcp.paper.tools.CommandTool;
import sh.aki.craftmcp.paper.tools.GameTools;
import sh.aki.craftmcp.paper.tools.PerformanceTool;
import sh.aki.craftmcp.paper.tools.PlayerInfoTool;
import sh.aki.craftmcp.paper.tools.PlayersTool;
import sh.aki.craftmcp.paper.tools.PluginsTool;
import sh.aki.craftmcp.paper.tools.StatusTool;
import sh.aki.craftmcp.paper.tools.WorldSettingsTool;
import sh.aki.craftmcp.paper.tools.WorldStatsTool;

import java.io.IOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.stream.Collectors;

public final class CraftMcpPlugin extends JavaPlugin implements TabExecutor {

    private ScheduleTools schedule;
    private WorldBackupTools worlds;

    private volatile Settings settings;
    private volatile Messages messages;
    private Approvals approvals;
    private RelayClient relay;
    private Pairing pairing;
    private final BlockListener blockListener = new BlockListener();
    private sh.aki.craftmcp.common.BlockLog blockLog;

    /** Before the worlds load: carry out a world restore planned with restore_world. */
    @Override
    public void onLoad() {
        Path root = getServer().getWorldContainer().toPath().toAbsolutePath().normalize();
        for (String line : WorldBackupTools.restore(root, getDataFolder().toPath()).apply()) {
            if (line.startsWith("Restored")) {
                getLogger().info(line);
            } else {
                getLogger().severe(line);
            }
        }
    }

    @Override
    public void onEnable() {
        approvals = new Approvals(this);
        PluginCommand cmd = Objects.requireNonNull(getCommand("craftmcp"));
        cmd.setExecutor(this);
        cmd.setTabCompleter(this);
        getServer().getPluginManager().registerEvents(blockListener, this);
        start();
        new Metrics(this, 36205);
    }

    @Override
    public void onDisable() {
        stop();
    }

    private void start() {
        saveDefaultConfig();
        reloadConfig();
        Path root = getServer().getWorldContainer().toPath().toAbsolutePath().normalize();
        settings = Settings.parse(new Settings.Source() {
            @Override
            public String getString(String path, String fallback) {
                return getConfig().getString(path, fallback);
            }

            @Override
            public int getInt(String path, int fallback) {
                return getConfig().getInt(path, fallback);
            }

            @Override
            public List<String> getStringList(String path) {
                return getConfig().getStringList(path);
            }
        }, root.getFileName() == null ? "server" : root.getFileName().toString());
        settings.warnings().forEach(w -> getLogger().warning("config.yml: " + w));
        try {
            messages = Messages.load(settings.language(), getDataFolder().toPath().resolve("lang"),
                    a -> a instanceof org.bukkit.entity.Player p ? p.locale() : null);
        } catch (IOException e) {
            getLogger().severe("Could not load messages: " + e);
        }
        worlds = new PaperWorldBackups(this, root, settings.keepWorldBackups(), settings.storage(), settings.storageKeep());
        if (settings.storage() != null) {
            getLogger().info("World backups are also copied to " + settings.storage().where());
        }
        if (settings.dailyBackupAt() != null) {
            worlds.startDaily(settings.dailyBackupAt(), settings.dailyBackupWorlds(), settings.keepWorldBackups(), getLogger());
        }
        if (settings.blockLogDays() > 0 && !Bukkit.getPluginManager().isPluginEnabled("CoreProtect")) {
            blockLog = new sh.aki.craftmcp.common.BlockLog(getDataFolder().toPath().resolve("block-log"),
                    settings.blockLogDays(), getLogger());
            blockListener.use(blockLog);
        }
        if (settings.relayUrl() == null || settings.relayToken().isEmpty()) {
            getLogger().warning("Not connected yet: run /craftmcp pair (or set relay.token for a relay you run yourself)");
            return;
        }
        PathPolicy paths = new PathPolicy(root, settings.allowedFiles(), settings.deniedFiles());
        Backups backups = new Backups(getDataFolder().toPath().resolve("backups"), root, settings.keepBackups());
        List<Tool> tools = new ArrayList<>();
        tools.add(new StatusTool(this));
        tools.add(new PerformanceTool(this));
        tools.add(new WorldStatsTool(this));
        tools.add(new WorldSettingsTool(this));
        tools.add(new PluginsTool(this));
        Path pluginsDir = getDataFolder().toPath().getParent();
        List<String> loaders = List.of("paper", "purpur", "spigot", "bukkit");
        CraftShelf shelf = new CraftShelf(CraftShelf.API, getPluginMeta().getVersion());
        Modrinth modrinth = new Modrinth(Modrinth.API, getPluginMeta().getVersion());
        tools.add(new PluginUpdatesTool(pluginsDir, loaders, Bukkit.getMinecraftVersion(), shelf, modrinth));
        tools.add(new InstallPluginTool(pluginsDir, getDataFolder().toPath().resolve("old-jars"), loaders,
                Bukkit.getMinecraftVersion(), shelf, modrinth, List.of(CraftShelf.FILES, "https://cdn.modrinth.com/")));
        tools.add(new sh.aki.craftmcp.common.tools.UpdateCraftMcpTool(pluginsDir, getDataFolder().toPath().resolve("old-jars"),
                "Paper", getPluginMeta().getVersion(), null));
        tools.add(new ProfileTool(this));
        tools.add(new LogsTool(root));
        tools.add(new SearchLogsTool(root));
        tools.add(new PlayersTool(this));
        tools.add(new PlayerInfoTool(this));
        tools.add(new AccessListsTool(this));
        tools.add(new InventoryTool(this));
        if (Bukkit.getPluginManager().isPluginEnabled("CoreProtect")) {
            tools.add(new BlockHistoryTool(this));
        } else if (blockLog != null) {
            tools.add(new sh.aki.craftmcp.common.tools.BlockLogTool(blockLog,
                    name -> Tasks.supply(this, () -> Bukkit.getPlayerExact(name)).thenCompose(p -> p == null
                            ? java.util.concurrent.CompletableFuture.completedFuture(null)
                            : Tasks.on(this, p, () -> new sh.aki.craftmcp.common.tools.BlockLogTool.Place(p.getWorld().getName(),
                            p.getLocation().getBlockX(), p.getLocation().getBlockY(), p.getLocation().getBlockZ()), () -> null)),
                    world -> world.isEmpty() ? Bukkit.getWorlds().get(0).getName()
                            : Bukkit.getWorld(world) == null ? null : Bukkit.getWorld(world).getName()));
        }
        if (Bukkit.getPluginManager().isPluginEnabled("LuckPerms")) {
            tools.add(new PermissionsTool());
        }
        CommandTool command = new CommandTool(this, new CommandPolicy(settings.dangerousCommands(), CraftMcpPlugin::aliases), settings.outputTicks());
        tools.add(command);
        schedule = new ScheduleTools(command, message -> sh.aki.craftmcp.paper.Tasks.global(this,
                () -> Bukkit.broadcast(Component.text(message))), getLogger(),
                getDataFolder().toPath().resolve("scheduled.json"));
        tools.addAll(schedule.tools());
        tools.addAll(worlds.tools());
        tools.addAll(new GameTools(this).tools());
        tools.addAll(FileTools.all(paths, backups, settings.maxFileKb(), CraftMcpPlugin::checkYaml));
        Guard guard = new Guard(settings.mode(), settings.maxMode(), settings.perMinute(), approvals,
                new AuditLog(getDataFolder().toPath().resolve("audit.log"), getLogger()));
        schedule.allowedWhen(() -> guard.mode().allows(sh.aki.craftmcp.common.Level.COMMAND));
        relay = new RelayClient(settings.relayUrl(), settings.relayToken(), serverInfo(), tools, guard, getLogger()).withApprovals(approvals);
        relay.start();
        getLogger().info("CraftMCP " + getPluginMeta().getVersion() + ": " + tools.size() + " tools, mode " + guard.mode().id() + " (the dashboard may choose up to " + guard.max().id() + ")");
    }

    /** What a label runs: the command's own name when it is an alias, and the lines of an alias in commands.yml. */
    private static List<String> aliases(String label) {
        List<String> runs = new ArrayList<>();
        Command c = Bukkit.getCommandMap().getCommand(label);
        if (c != null) {
            runs.add(c.getName());
        }
        Bukkit.getCommandAliases().forEach((name, lines) -> {
            if (name.equalsIgnoreCase(label)) {
                runs.addAll(List.of(lines));
            }
        });
        return runs;
    }

    /** Why YAML text is invalid, by Bukkit's own parser, or null. */
    private static String checkYaml(String text) {
        try {
            new org.bukkit.configuration.file.YamlConfiguration().loadFromString(text);
            return null;
        } catch (org.bukkit.configuration.InvalidConfigurationException e) {
            return e.getMessage() == null ? "invalid YAML" : e.getMessage();
        }
    }

    private RelayClient.ServerInfo serverInfo() {
        return new RelayClient.ServerInfo(settings.serverName(), "paper", Bukkit.getName() + " " + Bukkit.getVersion(),
                getPluginMeta().getVersion());
    }

    private void stop() {
        if (blockLog != null) {
            blockListener.use(null);
            blockLog.close();
            blockLog = null;
        }
        if (worlds != null) {
            worlds.stopDaily();
            worlds = null;
        }
        if (schedule != null) {
            schedule.shutdown();
            schedule = null;
        }
        if (pairing != null) {
            pairing.cancel();
            pairing = null;
        }
        if (approvals != null) {
            approvals.denyAll();
        }
        if (relay != null) {
            relay.stop();
            relay = null;
        }
    }

    public Settings settings() {
        return settings;
    }

    public Messages messages() {
        return messages;
    }

    @Override
    public boolean onCommand(CommandSender sender, Command command, String label, String[] args) {
        String sub = args.length == 0 ? "status" : args[0].toLowerCase(Locale.ROOT);
        boolean answering = sub.equals("approve") || sub.equals("deny");
        if (!sender.hasPermission(answering ? "craftmcp.approve" : "craftmcp.admin")) {
            messages.send(sender, "error.no-permission");
            return true;
        }
        // Only a person answers a request, never a command the AI or a command block runs.
        if (answering && !(sender instanceof org.bukkit.entity.Player || sender instanceof org.bukkit.command.ConsoleCommandSender
                || sender instanceof org.bukkit.command.RemoteConsoleCommandSender)) {
            messages.send(sender, "error.no-permission");
            return true;
        }
        switch (sub) {
            case "status" -> {
                boolean connected = relay != null && relay.isConnected();
                messages.send(sender, connected ? "status.connected" : "status.disconnected", settings.serverName(),
                        settings.relayUrl() == null ? "-" : settings.relayUrl().toString());
                if (!connected && relay != null && !relay.lastError().isEmpty()) {
                    messages.send(sender, "status.error", relay.lastError());
                }
                messages.send(sender, "status.levels", relay != null ? relay.modeText() : settings.mode().id());
                try {
                    var plans = WorldBackupTools.restore(getServer().getWorldContainer().toPath()
                            .toAbsolutePath().normalize(), getDataFolder().toPath()).pending();
                    if (!plans.isEmpty()) {
                        messages.send(sender, "restore.pending", sh.aki.craftmcp.common.WorldRestore.describe(plans));
                    }
                } catch (IOException e) {
                    getLogger().warning(e.getMessage());
                }
            }
            case "approve", "deny" -> {
                if (args.length < 2) {
                    messages.send(sender, "approval.which");
                } else if (!approvals.answer(args[1], sub.equals("approve"), sender)) {
                    messages.send(sender, "approval.unknown", args[1]);
                }
            }
            case "pair" -> pair(sender);
            case "backup" -> {
                if (worlds == null) {
                    return true;
                }
                messages.send(sender, "backup.start");
                worlds.backupNow(args.length > 1 ? List.of(args[1]) : List.of()).whenComplete((r, e) ->
                        sh.aki.craftmcp.paper.Tasks.global(this, () -> messages.send(sender,
                                e != null || r.error() ? "backup.failed" : "backup.done", e != null ? e.getMessage() : r.text())));
            }
            case "reload" -> {
                if (broken(sender, "reload.failed")) {
                    return true;
                }
                stop();
                start();
                messages.send(sender, "reload.done");
            }
            default -> {
                messages.send(sender, "help", getPluginMeta().getVersion());
                messages.send(sender, "help.backup");
            }
        }
        return true;
    }

    /**
     * Whether config.yml has a mistake in it, which is then told. Loading it anyway would forget the token and every
     * limit, and saving over it would lose what the owner wrote.
     */
    private boolean broken(CommandSender sender, String message) {
        String mistake = sh.aki.craftmcp.common.YamlSource.mistake(getDataFolder().toPath().resolve("config.yml"));
        if (mistake != null) {
            getLogger().warning("config.yml has a mistake: " + mistake);
            messages.send(sender, message);
        }
        return mistake != null;
    }

    /** Asks the relay for a code; once the owner confirms it on the website, stores the token and connects. */
    private void pair(CommandSender sender) {
        if (broken(sender, "pair.config")) {
            return;
        }
        if (settings.relayUrl() == null) {
            messages.send(sender, "pair.no-url");
            return;
        }
        if (pairing != null) {
            messages.send(sender, "pair.busy");
            return;
        }
        messages.send(sender, "pair.starting", settings.relayUrl().getHost());
        pairing = Pairing.start(settings.relayUrl(), serverInfo(), new Pairing.Listener() {
            @Override
            public void code(String code, String url, int expiresIn) {
                Component link = messages.get(sender, "pair.link", url).clickEvent(ClickEvent.openUrl(url));
                sh.aki.craftmcp.paper.Tasks.global(CraftMcpPlugin.this,
                        () -> messages.send(sender, "pair.code", code, link, Math.max(1, expiresIn / 60)));
            }

            @Override
            public void paired(String token, String name, String account) {
                sh.aki.craftmcp.paper.Tasks.global(CraftMcpPlugin.this, () -> {
                    pairing = null;
                    getConfig().set("relay.token", token);
                    saveConfig();
                    stop();
                    start();
                    messages.send(sender, "pair.done", name, account);
                    getLogger().info("Paired with " + settings.relayUrl().getHost() + " as " + name);
                });
            }

            @Override
            public void failed(String message) {
                sh.aki.craftmcp.paper.Tasks.global(CraftMcpPlugin.this, () -> {
                    pairing = null;
                    messages.send(sender, "pair.failed", message);
                });
            }
        });
    }

    @Override
    public List<String> onTabComplete(CommandSender sender, Command command, String alias, String[] args) {
        if (args.length == 1 && sender.hasPermission("craftmcp.admin")) {
            return List.of("status", "pair", "approve", "deny", "backup", "reload").stream()
                    .filter(s -> s.startsWith(args[0].toLowerCase(Locale.ROOT))).toList();
        }
        return List.of();
    }
}
