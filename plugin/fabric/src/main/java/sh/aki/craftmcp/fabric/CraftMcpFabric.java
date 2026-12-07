package sh.aki.craftmcp.fabric;

import com.mojang.brigadier.CommandDispatcher;
import com.mojang.brigadier.arguments.StringArgumentType;
import com.mojang.brigadier.context.CommandContext;
import net.fabricmc.api.DedicatedServerModInitializer;
import net.fabricmc.fabric.api.command.v2.CommandRegistrationCallback;
import net.fabricmc.fabric.api.event.lifecycle.v1.ServerLifecycleEvents;
import net.fabricmc.loader.api.FabricLoader;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.event.ClickEvent;
import net.minecraft.SharedConstants;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import sh.aki.craftmcp.common.AuditLog;
import sh.aki.craftmcp.common.CommandPolicy;
import sh.aki.craftmcp.common.Guard;
import sh.aki.craftmcp.common.Messages;
import sh.aki.craftmcp.common.Pairing;
import sh.aki.craftmcp.common.PathPolicy;
import sh.aki.craftmcp.common.RelayClient;
import sh.aki.craftmcp.common.Settings;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.common.WorldRestore;
import sh.aki.craftmcp.common.YamlSource;
import sh.aki.craftmcp.common.tools.Backups;
import sh.aki.craftmcp.common.tools.FileTools;
import sh.aki.craftmcp.common.tools.LogsTool;
import sh.aki.craftmcp.common.tools.PermissionsTool;
import sh.aki.craftmcp.common.tools.ScheduleTools;
import sh.aki.craftmcp.common.tools.SearchLogsTool;
import sh.aki.craftmcp.common.tools.WorldBackupTools;
import sh.aki.craftmcp.fabric.tools.CommandTool;
import sh.aki.craftmcp.fabric.tools.Console;
import sh.aki.craftmcp.fabric.tools.FabricWorldBackups;
import sh.aki.craftmcp.fabric.tools.GameTools;
import sh.aki.craftmcp.fabric.tools.InfoTools;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.logging.Handler;
import java.util.logging.LogRecord;
import java.util.logging.Logger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/** The Fabric server mod: the same CraftMCP as the Paper plugin, on a Fabric server. */
public final class CraftMcpFabric implements DedicatedServerModInitializer {

    private static final Pattern TOKEN_LINE = Pattern.compile("(?m)^(\\s+token:\\s*).*$");

    private final Logger log = logger();
    private final Path root = FabricLoader.getInstance().getGameDir().toAbsolutePath().normalize();
    private final Path dataDir = FabricLoader.getInstance().getConfigDir().resolve("craftmcp").toAbsolutePath().normalize();
    private final String version = FabricLoader.getInstance().getModContainer("craftmcp")
            .map(m -> m.getMetadata().getVersion().getFriendlyString()).orElse("?");

    private volatile Server server;
    private volatile Settings settings;
    private volatile Messages messages;
    private FabricApprovals approvals;
    private RelayClient relay;
    private Pairing pairing;
    private ScheduleTools schedule;
    private FabricWorldBackups worlds;

    /** java.util.logging, which the shared code uses, into the server's log. */
    private static Logger logger() {
        org.slf4j.Logger out = org.slf4j.LoggerFactory.getLogger("CraftMCP");
        Logger l = Logger.getLogger("sh.aki.craftmcp.fabric");
        l.setUseParentHandlers(false);
        l.addHandler(new Handler() {
            @Override
            public void publish(LogRecord r) {
                String m = r.getMessage();
                if (r.getThrown() != null) {
                    m += ": " + r.getThrown();
                }
                int v = r.getLevel().intValue();
                if (v >= java.util.logging.Level.SEVERE.intValue()) {
                    out.error(m);
                } else if (v >= java.util.logging.Level.WARNING.intValue()) {
                    out.warn(m);
                } else {
                    out.info(m);
                }
            }

            @Override
            public void flush() {
            }

            @Override
            public void close() {
            }
        });
        return l;
    }

    @Override
    public void onInitializeServer() {
        // Before the server and its worlds load: carry out a world restore planned with restore_world.
        for (String line : WorldBackupTools.restore(root, dataDir).apply()) {
            if (line.startsWith("Restored")) {
                log.info(line);
            } else {
                log.severe(line);
            }
        }
        CommandRegistrationCallback.EVENT.register((dispatcher, registries, environment) -> register(dispatcher));
        ServerLifecycleEvents.SERVER_STARTED.register(s -> {
            server = new Server(s);
            approvals = new FabricApprovals(this);
            start();
        });
        ServerLifecycleEvents.SERVER_STOPPING.register(s -> stop());
    }

    Server server() {
        return server;
    }

    Settings settings() {
        return settings;
    }

    Messages messages() {
        return messages;
    }

    Logger log() {
        return log;
    }

    private Path configFile() {
        return dataDir.resolve("config.yml");
    }

    private void start() {
        Map<?, ?> defaults;
        String text;
        try {
            Files.createDirectories(dataDir);
            try (InputStream in = CraftMcpFabric.class.getClassLoader().getResourceAsStream("craftmcp-config.yml")) {
                String bundled = new String(Objects.requireNonNull(in, "craftmcp-config.yml").readAllBytes(), StandardCharsets.UTF_8);
                defaults = YamlSource.map(bundled);
                if (!Files.exists(configFile())) {
                    Files.writeString(configFile(), bundled);
                }
            }
            text = Files.readString(configFile());
        } catch (IOException | RuntimeException e) {
            log.severe("Could not read " + configFile() + ": " + e);
            return;
        }
        settings = Settings.parse(new YamlSource(YamlSource.map(text), defaults),
                root.getFileName() == null ? "server" : root.getFileName().toString());
        settings.warnings().forEach(w -> log.warning("config.yml: " + w));
        try {
            messages = Messages.load(settings.language(), dataDir.resolve("lang"), a -> a instanceof Who w ? w.locale() : null);
        } catch (IOException e) {
            log.severe("Could not load messages: " + e);
        }
        worlds = new FabricWorldBackups(server, root, dataDir, settings.keepWorldBackups(), settings.storage(),
                settings.storageKeep(), log);
        if (settings.storage() != null) {
            log.info("World backups are also copied to " + settings.storage().where());
        }
        if (settings.dailyBackupAt() != null) {
            worlds.startDaily(settings.dailyBackupAt(), List.of(), settings.keepWorldBackups(), log);
        }
        if (settings.relayUrl() == null || settings.relayToken().isEmpty()) {
            log.warning("Not connected yet: run /craftmcp pair (or set relay.token for a relay you run yourself)");
            return;
        }
        PathPolicy paths = new PathPolicy(root, settings.allowedFiles(), settings.deniedFiles());
        Backups backups = new Backups(dataDir.resolve("backups"), root, settings.keepBackups());
        Console console = new Console(server);
        List<Tool> tools = new ArrayList<>(new InfoTools(server).tools());
        tools.add(new LogsTool(root));
        tools.add(new SearchLogsTool(root));
        if (FabricLoader.getInstance().isModLoaded("luckperms")) {
            tools.add(new PermissionsTool());
        }
        CommandTool command = new CommandTool(console, new CommandPolicy(settings.dangerousCommands()), settings.outputTicks(), log);
        tools.add(command);
        schedule = new ScheduleTools(command, message -> server.run(() -> server.get().getPlayerList()
                .broadcastSystemMessage(net.minecraft.network.chat.Component.literal(message), false)), log,
                dataDir.resolve("scheduled.json"));
        tools.addAll(schedule.tools());
        tools.addAll(worlds.tools());
        tools.addAll(new GameTools(console, log).tools());
        tools.addAll(FileTools.all(paths, backups, settings.maxFileKb(), CraftMcpFabric::checkConfig));
        Guard guard = new Guard(settings.allowed(), settings.perMinute(), approvals,
                new AuditLog(dataDir.resolve("audit.log"), log));
        relay = new RelayClient(settings.relayUrl(), settings.relayToken(), serverInfo(), tools, guard, log).withApprovals(approvals);
        relay.start();
        log.info("CraftMCP " + version + ": " + tools.size() + " tools, allowed levels "
                + settings.allowed().stream().map(l -> l.id()).sorted().collect(Collectors.joining(", ")));
    }

    /** YAML files are checked; others (JSON, TOML, properties) are taken as they are. */
    private static String checkConfig(String text) {
        return YamlSource.check(text);
    }

    private RelayClient.ServerInfo serverInfo() {
        return new RelayClient.ServerInfo(settings.serverName(), "fabric",
                "Fabric " + SharedConstants.getCurrentVersion().name(), version,
                settings.allowed().stream().map(l -> l.id()).sorted().toList());
    }

    private void stop() {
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

    private void register(CommandDispatcher<CommandSourceStack> d) {
        java.util.function.Predicate<CommandSourceStack> admin =
                s -> s.permissions().hasPermission(net.minecraft.server.permissions.Permissions.COMMANDS_OWNER);
        java.util.function.Predicate<CommandSourceStack> approver =
                s -> s.permissions().hasPermission(net.minecraft.server.permissions.Permissions.COMMANDS_ADMIN);
        var node = d.register(Commands.literal("craftmcp")
                .requires(approver)
                .executes(c -> status(c.getSource()))
                .then(Commands.literal("status").requires(admin).executes(c -> status(c.getSource())))
                .then(Commands.literal("pair").requires(admin).executes(c -> {
                    pair(Who.of(c.getSource()));
                    return 1;
                }))
                .then(Commands.literal("reload").requires(admin).executes(c -> {
                    stop();
                    start();
                    Who.of(c.getSource()).send(messages, "reload.done");
                    return 1;
                }))
                .then(Commands.literal("backup").requires(admin)
                        .executes(c -> backup(c, ""))
                        .then(Commands.argument("world", StringArgumentType.word())
                                .executes(c -> backup(c, StringArgumentType.getString(c, "world")))))
                .then(Commands.literal("approve").then(Commands.argument("id", StringArgumentType.word())
                        .executes(c -> answer(c, true))))
                .then(Commands.literal("deny").then(Commands.argument("id", StringArgumentType.word())
                        .executes(c -> answer(c, false)))));
        d.register(Commands.literal("cmcp").requires(approver).redirect(node).executes(c -> status(c.getSource())));
    }

    private int status(CommandSourceStack source) {
        Who who = Who.of(source);
        if (settings == null || messages == null) {
            return 0;
        }
        boolean connected = relay != null && relay.isConnected();
        who.send(messages, connected ? "status.connected" : "status.disconnected", settings.serverName(),
                settings.relayUrl() == null ? "-" : settings.relayUrl().toString());
        if (!connected && relay != null && !relay.lastError().isEmpty()) {
            who.send(messages, "status.error", relay.lastError());
        }
        who.send(messages, "status.levels", settings.allowed().stream().map(l -> l.id()).sorted()
                .collect(Collectors.joining(", ")));
        try {
            var plans = WorldBackupTools.restore(root, dataDir).pending();
            if (!plans.isEmpty()) {
                who.send(messages, "restore.pending", WorldRestore.describe(plans));
            }
        } catch (IOException e) {
            log.warning(e.getMessage());
        }
        return 1;
    }

    private int backup(CommandContext<CommandSourceStack> c, String world) {
        Who who = Who.of(c.getSource());
        if (worlds == null) {
            return 0;
        }
        who.send(messages, "backup.start");
        worlds.backupNow(world.isEmpty() ? List.of() : List.of(world)).whenComplete((r, e) -> server.run(() ->
                who.send(messages, e != null || r.error() ? "backup.failed" : "backup.done", e != null ? e.getMessage() : r.text())));
        return 1;
    }

    private int answer(CommandContext<CommandSourceStack> c, boolean yes) {
        String id = StringArgumentType.getString(c, "id");
        Who who = Who.of(c.getSource());
        if (approvals == null || !approvals.answer(id, yes, who.name())) {
            who.send(messages, "approval.unknown", id);
            return 0;
        }
        return 1;
    }

    /** Asks the relay for a code; once the owner confirms it on the website, stores the token and connects. */
    private void pair(Who who) {
        if (settings.relayUrl() == null) {
            who.send(messages, "pair.no-url");
            return;
        }
        if (pairing != null) {
            who.send(messages, "pair.busy");
            return;
        }
        who.send(messages, "pair.starting", settings.relayUrl().getHost());
        pairing = Pairing.start(settings.relayUrl(), serverInfo(), new Pairing.Listener() {
            @Override
            public void code(String code, String url, int expiresIn) {
                Component link = messages.get(who, "pair.link", url).clickEvent(ClickEvent.openUrl(url));
                server.run(() -> who.out().accept(Text.of(messages.get(who, "pair.code", code, link, Math.max(1, expiresIn / 60)))));
            }

            @Override
            public void paired(String token, String name, String account) {
                server.run(() -> {
                    pairing = null;
                    try {
                        String text = Files.readString(configFile());
                        Matcher m = TOKEN_LINE.matcher(text);
                        if (!m.find()) {
                            throw new IOException("no relay.token line in config.yml");
                        }
                        Files.writeString(configFile(), text.substring(0, m.start()) + m.group(1) + "\"" + token + "\""
                                + text.substring(m.end()));
                    } catch (IOException e) {
                        who.send(messages, "pair.failed", e.getMessage());
                        return;
                    }
                    stop();
                    start();
                    who.send(messages, "pair.done", name, account);
                    log.info("Paired with " + settings.relayUrl().getHost() + " as " + name);
                });
            }

            @Override
            public void failed(String message) {
                server.run(() -> {
                    pairing = null;
                    who.send(messages, "pair.failed", message);
                });
            }
        });
    }
}
