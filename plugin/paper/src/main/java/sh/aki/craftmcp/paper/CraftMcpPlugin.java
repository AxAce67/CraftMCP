package sh.aki.craftmcp.paper;

import org.bukkit.Bukkit;
import org.bukkit.command.Command;
import org.bukkit.command.CommandSender;
import org.bukkit.command.PluginCommand;
import org.bukkit.command.TabExecutor;
import org.bukkit.plugin.java.JavaPlugin;
import sh.aki.craftmcp.common.AuditLog;
import sh.aki.craftmcp.common.CommandPolicy;
import sh.aki.craftmcp.common.Guard;
import sh.aki.craftmcp.common.PathPolicy;
import sh.aki.craftmcp.common.RelayClient;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.paper.tools.CommandTool;
import sh.aki.craftmcp.paper.tools.FileTools;
import sh.aki.craftmcp.paper.tools.LogsTool;
import sh.aki.craftmcp.paper.tools.PlayersTool;
import sh.aki.craftmcp.paper.tools.StatusTool;

import java.io.IOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.stream.Collectors;

public final class CraftMcpPlugin extends JavaPlugin implements TabExecutor {

    private volatile Settings settings;
    private volatile Messages messages;
    private Approvals approvals;
    private RelayClient relay;

    @Override
    public void onEnable() {
        approvals = new Approvals(this);
        PluginCommand cmd = Objects.requireNonNull(getCommand("craftmcp"));
        cmd.setExecutor(this);
        cmd.setTabCompleter(this);
        start();
    }

    @Override
    public void onDisable() {
        stop();
    }

    private void start() {
        saveDefaultConfig();
        reloadConfig();
        Path root = getServer().getWorldContainer().toPath().toAbsolutePath().normalize();
        settings = Settings.parse(getConfig(), root.getFileName() == null ? "server" : root.getFileName().toString());
        settings.warnings().forEach(w -> getLogger().warning("config.yml: " + w));
        try {
            messages = Messages.load(settings.language(), getDataFolder().toPath().resolve("lang"));
        } catch (IOException e) {
            getLogger().severe("Could not load messages: " + e);
        }
        if (settings.relayUrl() == null || settings.relayToken().isEmpty()) {
            getLogger().warning("Not connecting: set relay.url and relay.token in plugins/CraftMCP/config.yml, then /craftmcp reload");
            return;
        }
        PathPolicy paths = new PathPolicy(root, settings.allowedFiles(), settings.deniedFiles());
        Backups backups = new Backups(getDataFolder().toPath().resolve("backups"), root, settings.keepBackups());
        List<Tool> tools = new ArrayList<>();
        tools.add(new StatusTool(this));
        tools.add(new LogsTool(root));
        tools.add(new PlayersTool(this));
        tools.add(new CommandTool(this, new CommandPolicy(settings.dangerousCommands()), settings.outputTicks()));
        tools.addAll(FileTools.all(paths, backups, settings.maxFileKb()));
        Guard guard = new Guard(settings.allowed(), settings.perMinute(), approvals,
                new AuditLog(getDataFolder().toPath().resolve("audit.log"), getLogger()));
        relay = new RelayClient(settings.relayUrl(), settings.relayToken(),
                new RelayClient.ServerInfo(settings.serverName(), "paper", Bukkit.getName() + " " + Bukkit.getVersion(),
                        getPluginMeta().getVersion()), tools, guard, getLogger());
        relay.start();
        getLogger().info("CraftMCP " + getPluginMeta().getVersion() + ": " + tools.size() + " tools, allowed levels "
                + settings.allowed().stream().map(l -> l.id()).sorted().collect(Collectors.joining(", ")));
    }

    private void stop() {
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
        switch (sub) {
            case "status" -> {
                boolean connected = relay != null && relay.isConnected();
                messages.send(sender, connected ? "status.connected" : "status.disconnected", settings.serverName(),
                        settings.relayUrl() == null ? "-" : settings.relayUrl().toString());
                if (!connected && relay != null && !relay.lastError().isEmpty()) {
                    messages.send(sender, "status.error", relay.lastError());
                }
                messages.send(sender, "status.levels", settings.allowed().stream().map(l -> l.id()).sorted()
                        .collect(Collectors.joining(", ")));
            }
            case "approve", "deny" -> {
                if (args.length < 2 || !approvals.answer(args[1], sub.equals("approve"), sender)) {
                    messages.send(sender, "approval.unknown", args.length < 2 ? "" : args[1]);
                }
            }
            case "reload" -> {
                stop();
                start();
                messages.send(sender, "reload.done");
            }
            default -> messages.send(sender, "help");
        }
        return true;
    }

    @Override
    public List<String> onTabComplete(CommandSender sender, Command command, String alias, String[] args) {
        if (args.length == 1 && sender.hasPermission("craftmcp.admin")) {
            return List.of("status", "approve", "deny", "reload").stream()
                    .filter(s -> s.startsWith(args[0].toLowerCase(Locale.ROOT))).toList();
        }
        return List.of();
    }
}
