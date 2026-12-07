package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import org.bukkit.Bukkit;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.lang.management.GarbageCollectorMXBean;
import java.lang.management.ManagementFactory;
import java.lang.management.OperatingSystemMXBean;
import java.util.Arrays;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;

/** How busy the server is: tick times, garbage collection, CPU and threads. */
public final class PerformanceTool extends BaseTool {

    private final Plugin plugin;

    public PerformanceTool(Plugin plugin) {
        super("performance", Level.READ, "Tick time of the last 100 ticks (median, 95th percentile, worst; on Folia the TPS of each region), TPS, garbage"
                + " collection, CPU load and threads. A tick over 50 ms means lag. For where the time goes, use"
                + " world_stats; if the spark plugin is installed and commands are allowed, `spark profiler start"
                + " --timeout 60` gives a full profile.", Schema.object().build());
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        return onMain(plugin, () -> {
            StringBuilder s = new StringBuilder();
            long[] ticks = Bukkit.getServer().getTickTimes().clone();
            Arrays.sort(ticks);
            double[] tps = Bukkit.getTPS();
            s.append(String.format(Locale.ROOT, "TPS (1m/5m/15m): %.1f / %.1f / %.1f%n", tps[0], tps[1], tps[2]));
            if (sh.aki.craftmcp.paper.Tasks.FOLIA) {
                s.append(regions());
            }
            if (ticks.length > 0) {
                int over = (int) Arrays.stream(ticks).filter(t -> t > 50_000_000L).count();
                s.append(String.format(Locale.ROOT,
                        "Tick time over the last %d ticks: median %.1f ms, 95th percentile %.1f ms, worst %.1f ms; %d over 50 ms%n",
                        ticks.length, ms(ticks[ticks.length / 2]), ms(ticks[(int) Math.min(ticks.length - 1, Math.floor(ticks.length * 0.95))]),
                        ms(ticks[ticks.length - 1]), over));
            }
            Runtime rt = Runtime.getRuntime();
            s.append(String.format(Locale.ROOT, "Memory: %d / %d MB used, %d MB max%n",
                    (rt.totalMemory() - rt.freeMemory()) >> 20, rt.totalMemory() >> 20, rt.maxMemory() >> 20));
            long uptime = Math.max(1, ManagementFactory.getRuntimeMXBean().getUptime());
            s.append("Garbage collection since start:\n");
            for (GarbageCollectorMXBean gc : ManagementFactory.getGarbageCollectorMXBeans()) {
                if (gc.getCollectionCount() < 0) {
                    continue;
                }
                s.append(String.format(Locale.ROOT, "  %s: %d runs, %.1f s in total (%.2f%% of uptime)%n",
                        gc.getName(), gc.getCollectionCount(), gc.getCollectionTime() / 1000.0, 100.0 * gc.getCollectionTime() / uptime));
            }
            OperatingSystemMXBean os = ManagementFactory.getOperatingSystemMXBean();
            s.append("CPU cores: ").append(os.getAvailableProcessors());
            if (os instanceof com.sun.management.OperatingSystemMXBean sun) {
                s.append(String.format(Locale.ROOT, ", load: server process %.0f%%, whole machine %.0f%%",
                        100 * Math.max(0, sun.getProcessCpuLoad()), 100 * Math.max(0, sun.getCpuLoad())));
            }
            s.append(String.format(Locale.ROOT, ", system load average %.2f%n", os.getSystemLoadAverage()));
            s.append("Threads: ").append(ManagementFactory.getThreadMXBean().getThreadCount()).append('\n');
            s.append("JVM: ").append(System.getProperty("java.vm.name")).append(' ').append(System.getProperty("java.version"))
                    .append(", arguments: ").append(String.join(" ", ManagementFactory.getRuntimeMXBean().getInputArguments().stream()
                            .filter(a -> a.startsWith("-Xm") || a.startsWith("-XX:+Use") || a.startsWith("-XX:MaxGCPauseMillis"))
                            .toList())).append('\n');
            s.append("spark installed: ").append(Bukkit.getPluginManager().getPlugin("spark") != null);
            return ToolResult.ok(s.toString());
        });
    }

    /** Folia: each region ticks on its own, so the TPS where the worlds' spawns and the players are. */
    private static String regions() {
        java.lang.reflect.Method m;
        try {
            m = Bukkit.getServer().getClass().getMethod("getRegionTPS", org.bukkit.Location.class);
        } catch (NoSuchMethodException e) {
            return "";
        }
        StringBuilder s = new StringBuilder("TPS by region (Folia; 5s / 1m / 5m):\n");
        java.util.Map<String, org.bukkit.Location> where = new java.util.LinkedHashMap<>();
        for (org.bukkit.World w : Bukkit.getWorlds()) {
            where.put(w.getName() + " spawn", w.getSpawnLocation());
        }
        for (org.bukkit.entity.Player p : Bukkit.getOnlinePlayers()) {
            if (where.size() >= 20) {
                break;
            }
            where.put("near " + p.getName(), p.getLocation());
        }
        int shown = 0;
        for (java.util.Map.Entry<String, org.bukkit.Location> e : where.entrySet()) {
            try {
                double[] tps = (double[]) m.invoke(Bukkit.getServer(), e.getValue());
                if (tps != null && tps.length >= 4) {
                    s.append(String.format(Locale.ROOT, "  %s: %.1f / %.1f / %.1f%n", e.getKey(), tps[0], tps[2], tps[3]));
                    shown++;
                }
            } catch (ReflectiveOperationException | RuntimeException ignored) {
                // that region is not loaded
            }
        }
        return shown == 0 ? "TPS by region (Folia): no region is ticking right now\n" : s.toString();
    }

    private static double ms(long nanos) {
        return nanos / 1_000_000.0;
    }
}
