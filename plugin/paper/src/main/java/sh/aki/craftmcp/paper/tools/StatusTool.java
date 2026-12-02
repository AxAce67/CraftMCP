package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import org.bukkit.Bukkit;
import org.bukkit.World;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.lang.management.ManagementFactory;
import java.util.Arrays;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;
import java.util.stream.Collectors;

public final class StatusTool extends BaseTool {

    private final Plugin plugin;

    public StatusTool(Plugin plugin) {
        super("server_status", Level.READ, "Server software and version, TPS and tick time, memory, players, worlds"
                + " and installed plugins. Start here to understand the server.", Schema.object().build());
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        return onMain(plugin, () -> {
            StringBuilder s = new StringBuilder();
            double[] tps = Bukkit.getTPS();
            Runtime rt = Runtime.getRuntime();
            long uptime = ManagementFactory.getRuntimeMXBean().getUptime() / 1000;
            s.append("Server: ").append(Bukkit.getName()).append(' ').append(Bukkit.getVersion()).append('\n');
            s.append("Minecraft: ").append(Bukkit.getMinecraftVersion()).append('\n');
            s.append(String.format(Locale.ROOT, "TPS (1m/5m/15m): %.1f / %.1f / %.1f, average tick %.1f ms%n",
                    tps[0], tps[1], tps[2], Bukkit.getAverageTickTime()));
            s.append(String.format(Locale.ROOT, "Memory: %d / %d MB used, %d MB max%n",
                    (rt.totalMemory() - rt.freeMemory()) >> 20, rt.totalMemory() >> 20, rt.maxMemory() >> 20));
            s.append("Uptime: ").append(uptime / 3600).append("h ").append(uptime % 3600 / 60).append("m\n");
            s.append("Players: ").append(Bukkit.getOnlinePlayers().size()).append(" / ").append(Bukkit.getMaxPlayers())
                    .append(", online mode ").append(Bukkit.getOnlineMode()).append(", whitelist ")
                    .append(Bukkit.hasWhitelist()).append('\n');
            s.append("View / simulation distance: ").append(Bukkit.getViewDistance()).append(" / ")
                    .append(Bukkit.getSimulationDistance()).append('\n');
            s.append("Worlds:\n");
            for (World w : Bukkit.getWorlds()) {
                s.append("  ").append(w.getName()).append(" (").append(w.getEnvironment().name().toLowerCase(Locale.ROOT))
                        .append("): ").append(w.getLoadedChunks().length).append(" chunks, ")
                        .append(w.getEntityCount()).append(" entities, ").append(w.getPlayerCount()).append(" players\n");
            }
            s.append("Plugins:\n");
            s.append(Arrays.stream(Bukkit.getPluginManager().getPlugins())
                    .sorted((a, b) -> a.getName().compareToIgnoreCase(b.getName()))
                    .map(p -> "  " + p.getName() + " " + p.getPluginMeta().getVersion() + (p.isEnabled() ? "" : " (disabled)"))
                    .collect(Collectors.joining("\n")));
            return ToolResult.ok(s.toString());
        });
    }
}
