package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import org.bukkit.Bukkit;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.StackProfiler;
import sh.aki.craftmcp.common.ToolResult;

import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Function;

/** Finds what makes the server slow: samples the server thread for a while, like spark's profiler. */
public final class ProfileTool extends BaseTool {

    private record Target(java.util.function.Supplier<java.util.List<Thread>> threads, Function<String, String> owner) {
    }

    private final Plugin plugin;
    private final AtomicBoolean running = new AtomicBoolean();

    public ProfileTool(Plugin plugin) {
        super("profile_server", Level.READ, "Finds the cause of lag: samples the server thread for some seconds and"
                + " reports how busy it is, how much time each plugin takes (and in which methods), what the server"
                + " itself spends time on (entities, block entities, chunk loading, world generation, redstone, ...)"
                + " and the hottest methods. Run it while the lag happens. Use performance first for tick times.",
                Schema.object()
                        .integer("seconds", "How long to sample (default 15, 5 to 60).", false)
                        .build());
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        int seconds = Math.max(5, Math.min(60, Schema.integer(args, "seconds", 15)));
        if (!running.compareAndSet(false, true)) {
            return CompletableFuture.completedFuture(ToolResult.error("A profile is already running. Wait for it."));
        }
        return onMain(plugin, () -> {
            Map<String, String> mains = new HashMap<>();
            for (Plugin p : Bukkit.getPluginManager().getPlugins()) {
                mains.put(p.getClass().getName(), p.getName());
            }
            Thread here = Thread.currentThread();
            // Folia ticks regions on a pool of threads; the global region's thread does little.
            java.util.function.Supplier<java.util.List<Thread>> threads = sh.aki.craftmcp.paper.Tasks.FOLIA
                    ? () -> Thread.getAllStackTraces().keySet().stream()
                            .filter(t -> t.getName().contains("Region Scheduler Thread")).toList()
                    : () -> java.util.List.of(here);
            return new Target(threads, StackProfiler.byPackage(mains));
        }).thenCompose(target -> {
            CompletableFuture<ToolResult> f = new CompletableFuture<>();
            Thread sampler = new Thread(() -> {
                try {
                    f.complete(ToolResult.ok(StackProfiler.profile(target.threads(), seconds * 1000L, 5, target.owner())));
                } catch (InterruptedException e) {
                    f.complete(ToolResult.error("Interrupted."));
                } catch (RuntimeException e) {
                    f.complete(ToolResult.error("Profiling failed: " + e));
                }
            }, "CraftMCP profiler");
            sampler.setDaemon(true);
            sampler.start();
            return f;
        }).whenComplete((r, e) -> running.set(false));
    }
}
