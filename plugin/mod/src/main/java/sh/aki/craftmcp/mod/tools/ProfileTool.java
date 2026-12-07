package sh.aki.craftmcp.mod.tools;

import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.StackProfiler;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;
import sh.aki.craftmcp.mod.Platform;
import sh.aki.craftmcp.mod.Server;

import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.function.Function;

/** Finds what makes the server slow: samples the server thread for a while, like spark's profiler. */
public final class ProfileTool extends SimpleTool {

    private final Server server;
    private final Platform platform;
    private final AtomicBoolean running = new AtomicBoolean();
    private volatile Function<String, String> owners;

    public ProfileTool(Server server, Platform platform) {
        super("profile_server", Level.READ, "Finds the cause of lag: samples the server thread for some seconds and"
                + " reports how busy it is, how much time each mod takes (and in which methods), what the server"
                + " itself spends time on (entities, block entities, chunk loading, world generation, redstone, ...)"
                + " and the hottest methods. Run it while the lag happens. Use performance first for tick times.",
                Schema.object()
                        .integer("seconds", "How long to sample (default 15, 5 to 60).", false)
                        .build());
        this.server = server;
        this.platform = platform;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        int seconds = Math.max(5, Math.min(60, Schema.integer(args, "seconds", 15)));
        if (!running.compareAndSet(false, true)) {
            return CompletableFuture.completedFuture(ToolResult.error("A profile is already running. Wait for it."));
        }
        return server.supply(Thread::currentThread).thenCompose(thread -> {
            CompletableFuture<ToolResult> f = new CompletableFuture<>();
            Thread sampler = new Thread(() -> {
                try {
                    if (owners == null) {
                        // reading the jars takes a moment, so only once
                        owners = StackProfiler.byJars(platform.codeJars());
                    }
                    f.complete(ToolResult.ok(StackProfiler.profile(() -> List.of(thread), seconds * 1000L, 5, owners, "mod")));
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
