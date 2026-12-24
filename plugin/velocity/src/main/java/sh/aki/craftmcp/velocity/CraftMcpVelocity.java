package sh.aki.craftmcp.velocity;

import com.google.inject.Inject;
import com.velocitypowered.api.command.CommandSource;
import com.velocitypowered.api.command.SimpleCommand;
import com.velocitypowered.api.event.Subscribe;
import com.velocitypowered.api.event.proxy.ProxyInitializeEvent;
import com.velocitypowered.api.event.proxy.ProxyShutdownEvent;
import com.velocitypowered.api.plugin.Dependency;
import com.velocitypowered.api.plugin.Plugin;
import com.velocitypowered.api.plugin.annotation.DataDirectory;
import com.velocitypowered.api.proxy.Player;
import com.velocitypowered.api.proxy.ProxyServer;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.event.ClickEvent;
import org.yaml.snakeyaml.Yaml;
import sh.aki.craftmcp.common.AuditLog;
import sh.aki.craftmcp.common.CommandPolicy;
import sh.aki.craftmcp.common.Guard;
import sh.aki.craftmcp.common.Messages;
import sh.aki.craftmcp.common.Pairing;
import sh.aki.craftmcp.common.PathPolicy;
import sh.aki.craftmcp.common.RelayClient;
import sh.aki.craftmcp.common.Settings;
import sh.aki.craftmcp.common.YamlSource;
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
import sh.aki.craftmcp.velocity.bstats.Metrics;
import sh.aki.craftmcp.velocity.tools.CommandTool;
import sh.aki.craftmcp.velocity.tools.PlayerInfoTool;
import sh.aki.craftmcp.velocity.tools.PlayersTool;
import sh.aki.craftmcp.velocity.tools.PluginsTool;
import sh.aki.craftmcp.velocity.tools.ProxyStatusTool;

import java.io.IOException;
import java.io.InputStream;
import java.io.StringReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.TimeUnit;
import java.util.logging.Handler;
import java.util.logging.LogRecord;
import java.util.logging.Logger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Plugin(id = "craftmcp", name = "CraftMCP", version = BuildInfo.VERSION, url = "https://github.com/AxAce67/CraftMCP",
        description = "Lets AI assistants manage this proxy through MCP, safely.", authors = {"AxAce67"},
        dependencies = {@Dependency(id = "luckperms", optional = true)})
public final class CraftMcpVelocity implements CommandTool.Host {

    private ScheduleTools schedule;

    private static final Pattern TOKEN_LINE = Pattern.compile("(?m)^(\\s+token:\\s*).*$");

    private final ProxyServer proxy;
    private final Path dataDir;
    private final Logger log;
    private final Path root = Path.of("").toAbsolutePath().normalize();
    private volatile Settings settings;
    private volatile Messages messages;
    private Approvals approvals;
    private RelayClient relay;
    private Pairing pairing;
    private final Metrics.Factory metrics;

    @Inject
    public CraftMcpVelocity(ProxyServer proxy, org.slf4j.Logger logger, @DataDirectory Path dataDir, Metrics.Factory metrics) {
        this.metrics = metrics;
        this.proxy = proxy;
        this.dataDir = dataDir;
        this.log = julLogger(logger);
    }

    /** The shared code logs with java.util.logging; this passes it on to Velocity's logger. */
    private static Logger julLogger(org.slf4j.Logger to) {
        Logger l = Logger.getAnonymousLogger();
        l.setUseParentHandlers(false);
        l.addHandler(new Handler() {
            @Override
            public void publish(LogRecord r) {
                int level = r.getLevel().intValue();
                if (level >= java.util.logging.Level.SEVERE.intValue()) {
                    to.error(r.getMessage(), r.getThrown());
                } else if (level >= java.util.logging.Level.WARNING.intValue()) {
                    to.warn(r.getMessage(), r.getThrown());
                } else if (level >= java.util.logging.Level.INFO.intValue()) {
                    to.info(r.getMessage(), r.getThrown());
                } else {
                    to.debug(r.getMessage(), r.getThrown());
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

    @Subscribe
    public void onInitialize(ProxyInitializeEvent event) {
        approvals = new Approvals(this);
        proxy.getCommandManager().register(proxy.getCommandManager().metaBuilder("craftmcp").aliases("cmcp").plugin(this).build(),
                new CraftMcpCommand());
        start();
        metrics.make(this, 36206);
    }

    @Subscribe
    public void onShutdown(ProxyShutdownEvent event) {
        stop();
    }

    @Override
    public ProxyServer proxy() {
        return proxy;
    }

    @Override
    public Logger log() {
        return log;
    }

    Settings settings() {
        return settings;
    }

    Messages messages() {
        return messages;
    }

    private Path configFile() {
        return dataDir.resolve("config.yml");
    }

    private void start() {
        try {
            Files.createDirectories(dataDir);
            if (!Files.exists(configFile())) {
                try (InputStream in = getClass().getClassLoader().getResourceAsStream("config.yml")) {
                    Files.copy(java.util.Objects.requireNonNull(in, "config.yml"), configFile());
                }
            }
            String text = Files.readString(configFile(), StandardCharsets.UTF_8);
            Map<?, ?> defaults;
            try (InputStream in = getClass().getClassLoader().getResourceAsStream("config.yml")) {
                defaults = yamlMap(new String(java.util.Objects.requireNonNull(in, "config.yml").readAllBytes(), StandardCharsets.UTF_8));
            }
            String mistake = YamlSource.mistake(configFile());
            if (mistake != null) {
                log.severe("config.yml has a mistake, so CraftMCP does not connect: " + mistake);
            }
            settings = Settings.parse(new YamlSource(mistake != null ? Map.of() : yamlMap(text), defaults), root.getFileName() == null ? "proxy" : root.getFileName().toString());
        } catch (IOException | RuntimeException e) {
            log.severe("Could not read config.yml: " + e);
            return;
        }
        settings.warnings().forEach(w -> log.warning("config.yml: " + w));
        try {
            messages = Messages.load(settings.language(), dataDir.resolve("lang"),
                    a -> a instanceof Player p ? p.getEffectiveLocale() : null);
        } catch (IOException e) {
            log.severe("Could not load messages: " + e);
        }
        if (settings.relayUrl() == null || settings.relayToken().isEmpty()) {
            log.warning("Not connected yet: run /craftmcp pair (or set relay.token for a relay you run yourself)");
            return;
        }
        PathPolicy paths = new PathPolicy(root, settings.allowedFiles(), settings.deniedFiles());
        Backups backups = new Backups(dataDir.resolve("backups"), root, settings.keepBackups());
        List<Tool> tools = new ArrayList<>();
        tools.add(new ProxyStatusTool(proxy));
        tools.add(new sh.aki.craftmcp.velocity.tools.PerformanceTool(proxy));
        tools.add(new sh.aki.craftmcp.velocity.tools.ProfileTool(proxy));
        tools.add(new PlayersTool(proxy));
        tools.add(new PluginsTool(proxy));
        tools.add(new PlayerInfoTool(proxy));
        CraftShelf shelf = new CraftShelf(CraftShelf.API, BuildInfo.VERSION);
        Modrinth modrinth = new Modrinth(Modrinth.API, BuildInfo.VERSION);
        tools.add(new PluginUpdatesTool(root.resolve("plugins"), List.of("velocity"), null, shelf, modrinth));
        tools.add(new InstallPluginTool(root.resolve("plugins"), dataDir.resolve("old-jars"), List.of("velocity"), null,
                shelf, modrinth, List.of(CraftShelf.FILES, "https://cdn.modrinth.com/")));
        tools.add(new sh.aki.craftmcp.common.tools.UpdateCraftMcpTool(root.resolve("plugins"), dataDir.resolve("old-jars"),
                "Velocity", BuildInfo.VERSION, null));
        if (proxy.getPluginManager().isLoaded("luckperms")) {
            tools.add(new PermissionsTool());
        }
        tools.add(new LogsTool(root));
        tools.add(new SearchLogsTool(root));
        CommandTool command = new CommandTool(this, new CommandPolicy(settings.dangerousCommands(), this::aliases), settings.outputTicks() * 50L);
        tools.add(command);
        schedule = new ScheduleTools(command, message -> proxy.sendMessage(Component.text(message)), log,
                dataDir.resolve("scheduled.json"));
        tools.addAll(schedule.tools());
        tools.addAll(new sh.aki.craftmcp.velocity.tools.GameTools(proxy, log).tools());
        tools.addAll(FileTools.all(paths, backups, settings.maxFileKb(), YamlSource::check));
        Guard guard = new Guard(settings.mode(), settings.maxMode(), settings.perMinute(), approvals, new AuditLog(dataDir.resolve("audit.log"), log));
        schedule.allowedWhen(() -> guard.mode().allows(sh.aki.craftmcp.common.Level.COMMAND));
        relay = new RelayClient(settings.relayUrl(), settings.relayToken(), serverInfo(), tools, guard, log).withApprovals(approvals);
        relay.start();
        log.info("CraftMCP " + BuildInfo.VERSION + ": " + tools.size() + " tools, mode " + guard.mode().id() + " (the dashboard may choose up to " + guard.max().id() + ")");
    }

    /** Every name of the command: velocity.toml and config.yml may know it by another. */
    private List<String> aliases(String label) {
        com.velocitypowered.api.command.CommandMeta meta = proxy.getCommandManager().getCommandMeta(label);
        return meta == null ? List.of() : List.copyOf(meta.getAliases());
    }

    private static Map<?, ?> yamlMap(String text) {
        Object loaded = new Yaml().load(new StringReader(text));
        return loaded instanceof Map<?, ?> m ? m : Map.of();
    }

    private RelayClient.ServerInfo serverInfo() {
        return new RelayClient.ServerInfo(settings.serverName(), "velocity",
                proxy.getVersion().getName() + " " + proxy.getVersion().getVersion(), BuildInfo.VERSION);
    }

    private void stop() {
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

    @Override
    public void later(Runnable task, long millis) {
        proxy.getScheduler().buildTask(this, task).delay(millis, TimeUnit.MILLISECONDS).schedule();
    }

    private final class CraftMcpCommand implements SimpleCommand {
        @Override
        public void execute(Invocation invocation) {
            CommandSource sender = invocation.source();
            String[] args = invocation.arguments();
            String sub = args.length == 0 ? "status" : args[0].toLowerCase(Locale.ROOT);
            boolean answering = sub.equals("approve") || sub.equals("deny");
            if (messages == null) {
                sender.sendMessage(Component.text("CraftMCP could not start; see the console."));
                return;
            }
            if (!sender.hasPermission(answering ? "craftmcp.approve" : "craftmcp.admin")) {
                messages.send(sender, "error.no-permission");
                return;
            }
            // Only a person answers a request, never a command the AI runs.
            if (answering && !(sender instanceof Player || sender instanceof com.velocitypowered.api.proxy.ConsoleCommandSource)) {
                messages.send(sender, "error.no-permission");
                return;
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
                }
                case "approve", "deny" -> {
                    if (args.length < 2) {
                        messages.send(sender, "approval.which");
                    } else if (!approvals.answer(args[1], sub.equals("approve"), sender)) {
                        messages.send(sender, "approval.unknown", args[1]);
                    }
                }
                case "pair" -> pair(sender);
                case "reload" -> {
                    if (broken(sender, "reload.failed")) {
                        return; // stopping first would leave the proxy without its connection
                    }
                    stop();
                    start();
                    messages.send(sender, "reload.done");
                }
                default -> messages.send(sender, "help", BuildInfo.VERSION);
            }
        }

        @Override
        public List<String> suggest(Invocation invocation) {
            String[] args = invocation.arguments();
            if (args.length <= 1 && invocation.source().hasPermission("craftmcp.admin")) {
                String start = args.length == 0 ? "" : args[0].toLowerCase(Locale.ROOT);
                return List.of("status", "pair", "approve", "deny", "reload").stream().filter(s -> s.startsWith(start)).toList();
            }
            return List.of();
        }
    }

    /** Whether config.yml has a mistake in it, which is then told. */
    private boolean broken(CommandSource sender, String message) {
        String mistake = YamlSource.mistake(configFile());
        if (mistake != null) {
            log.warning("config.yml has a mistake: " + mistake);
            messages.send(sender, message);
        }
        return mistake != null;
    }

    /** Asks the relay for a code; once the owner confirms it on the website, stores the token and connects. */
    private void pair(CommandSource sender) {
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
                messages.send(sender, "pair.code", code, link, Math.max(1, expiresIn / 60));
            }

            @Override
            public void paired(String token, String name, String account) {
                pairing = null;
                try {
                    String text = Files.readString(configFile(), StandardCharsets.UTF_8);
                    Matcher m = TOKEN_LINE.matcher(text);
                    if (!m.find()) {
                        throw new IOException("no relay.token line in config.yml");
                    }
                    Files.writeString(configFile(), text.substring(0, m.start()) + m.group(1) + "\"" + token + "\""
                            + text.substring(m.end()), StandardCharsets.UTF_8);
                } catch (IOException e) {
                    messages.send(sender, "pair.failed", e.getMessage());
                    return;
                }
                stop();
                start();
                messages.send(sender, "pair.done", name, account);
                log.info("Paired with " + settings.relayUrl().getHost() + " as " + name);
            }

            @Override
            public void failed(String message) {
                pairing = null;
                messages.send(sender, "pair.failed", message);
            }
        });
    }
}
