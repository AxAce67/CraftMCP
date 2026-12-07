package sh.aki.craftmcp.velocity.tools;

import com.google.gson.JsonObject;
import com.velocitypowered.api.plugin.PluginContainer;
import com.velocitypowered.api.proxy.ProxyServer;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.StackProfiler;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;

/** What keeps the proxy busy: samples its network and event threads, and the time each plugin takes. */
public final class ProfileTool extends SimpleTool {

    private final ProxyServer proxy;
    private final AtomicBoolean running = new AtomicBoolean();

    public ProfileTool(ProxyServer proxy) {
        super("profile_server", Level.READ, "Finds what keeps the proxy busy: samples its network and event threads"
                + " for some seconds and reports how busy they are, how much time each plugin takes (and in which"
                + " methods) and the hottest methods. Run it while players notice delays.", Schema.object()
                .integer("seconds", "How long to sample (default 15, 5 to 60).", false)
                .build());
        this.proxy = proxy;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        int seconds = Math.max(5, Math.min(60, Schema.integer(args, "seconds", 15)));
        if (!running.compareAndSet(false, true)) {
            return CompletableFuture.completedFuture(ToolResult.error("A profile is already running. Wait for it."));
        }
        Map<String, String> mains = new HashMap<>();
        for (PluginContainer p : proxy.getPluginManager().getPlugins()) {
            p.getInstance().ifPresent(i -> mains.put(i.getClass().getName(), p.getDescription().getName().orElse(p.getDescription().getId())));
        }
        CompletableFuture<ToolResult> f = new CompletableFuture<>();
        Thread sampler = new Thread(() -> {
            try {
                f.complete(ToolResult.ok(StackProfiler.profile(ProfileTool::workers, seconds * 1000L, 5,
                        StackProfiler.byPackage(mains), "plugin", "network and events")));
            } catch (InterruptedException e) {
                f.complete(ToolResult.error("Interrupted."));
            } catch (RuntimeException e) {
                f.complete(ToolResult.error("Profiling failed: " + e));
            } finally {
                running.set(false);
            }
        }, "CraftMCP profiler");
        sampler.setDaemon(true);
        sampler.start();
        return f;
    }

    /** Velocity's Netty event loops and its event and task executors. */
    private static List<Thread> workers() {
        return Thread.getAllStackTraces().keySet().stream().filter(t -> {
            String n = t.getName();
            return n.contains("Netty") || n.startsWith("Velocity Async Event Executor") || n.startsWith("Velocity Task Scheduler");
        }).toList();
    }
}
