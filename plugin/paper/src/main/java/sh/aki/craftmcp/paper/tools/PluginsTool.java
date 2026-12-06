package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import io.papermc.paper.plugin.configuration.PluginMeta;
import org.bukkit.Bukkit;
import org.bukkit.command.Command;
import org.bukkit.command.PluginCommand;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/** The installed plugins, and for one plugin its details and commands, so the AI uses the right commands. */
public final class PluginsTool extends BaseTool {

    private final Plugin plugin;

    public PluginsTool(Plugin plugin) {
        super("list_plugins", Level.READ, "Installed plugins with version and whether they are enabled. With a name:"
                + " that plugin's description, authors, website, dependencies, data folder and its commands with usage"
                + " and permission. Use it before running a plugin's commands or editing its config.", Schema.object()
                .string("name", "A plugin name for its details (case-insensitive).", false)
                .build());
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String name = Schema.string(args, "name", "").trim();
        return onMain(plugin, () -> {
            Plugin[] all = Bukkit.getPluginManager().getPlugins();
            if (name.isEmpty()) {
                StringBuilder s = new StringBuilder(all.length + " plugins:\n");
                Arrays.stream(all).sorted(Comparator.comparing(p -> p.getName().toLowerCase(Locale.ROOT))).forEach(p -> {
                    PluginMeta m = p.getPluginMeta();
                    s.append("  ").append(p.getName()).append(' ').append(m.getVersion());
                    if (!p.isEnabled()) {
                        s.append(" (disabled)");
                    }
                    String d = m.getDescription();
                    if (d != null && !d.isBlank()) {
                        s.append(" - ").append(shorten(d, 100));
                    }
                    s.append('\n');
                });
                return ToolResult.ok(s.toString());
            }
            Plugin p = Arrays.stream(all).filter(x -> x.getName().equalsIgnoreCase(name)).findFirst().orElse(null);
            if (p == null) {
                return ToolResult.error("No plugin named " + name + ". Call list_plugins without a name to see them all.");
            }
            PluginMeta m = p.getPluginMeta();
            StringBuilder s = new StringBuilder();
            s.append(p.getName()).append(' ').append(m.getVersion()).append(p.isEnabled() ? " (enabled)" : " (disabled)").append('\n');
            line(s, "Description", m.getDescription());
            line(s, "Authors", String.join(", ", m.getAuthors()));
            line(s, "Website", m.getWebsite());
            line(s, "Main class", m.getMainClass());
            line(s, "API version", m.getAPIVersion());
            line(s, "Depends on", String.join(", ", m.getPluginDependencies()));
            line(s, "Soft depends on", String.join(", ", m.getPluginSoftDependencies()));
            line(s, "Data folder", Bukkit.getWorldContainer().toPath().toAbsolutePath().normalize()
                    .relativize(p.getDataFolder().toPath().toAbsolutePath().normalize()).toString().replace('\\', '/') + "/");
            List<Map.Entry<String, Command>> commands = Bukkit.getCommandMap().getKnownCommands().entrySet().stream()
                    .filter(e -> !e.getKey().contains(":") && e.getValue() instanceof PluginCommand pc && pc.getPlugin() == p
                            && e.getKey().equalsIgnoreCase(pc.getName()))
                    .sorted(Map.Entry.comparingByKey())
                    .toList();
            if (commands.isEmpty()) {
                s.append("Commands: none registered through plugin.yml (it may register commands another way).\n");
            } else {
                s.append("Commands:\n");
                for (Map.Entry<String, Command> e : commands) {
                    Command c = e.getValue();
                    s.append("  /").append(c.getName());
                    if (!c.getAliases().isEmpty()) {
                        s.append(" (aliases: ").append(String.join(", ", c.getAliases())).append(')');
                    }
                    if (c.getDescription() != null && !c.getDescription().isBlank()) {
                        s.append(" - ").append(shorten(c.getDescription(), 120));
                    }
                    s.append('\n');
                    if (c.getUsage() != null && !c.getUsage().isBlank() && !c.getUsage().equals("/<command>")) {
                        s.append("      usage: ").append(c.getUsage().replace("<command>", c.getName())).append('\n');
                    }
                    if (c.getPermission() != null) {
                        s.append("      permission: ").append(c.getPermission()).append('\n');
                    }
                }
            }
            return ToolResult.ok(s.toString());
        });
    }

    private static void line(StringBuilder s, String label, String value) {
        if (value != null && !value.isBlank()) {
            s.append(label).append(": ").append(value).append('\n');
        }
    }

    private static String shorten(String text, int max) {
        String t = text.replaceAll("\\s+", " ").trim();
        return t.length() <= max ? t : t.substring(0, max - 1) + "…";
    }
}
