package sh.aki.craftmcp.velocity.tools;

import com.google.gson.JsonObject;
import com.velocitypowered.api.proxy.ProxyServer;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.JvmStats;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.lang.management.ManagementFactory;
import java.time.Duration;
import java.util.concurrent.CompletableFuture;

/** How the proxy process is doing: memory, garbage collection, CPU and threads. A proxy has no ticks. */
public final class PerformanceTool extends SimpleTool {

    private final ProxyServer proxy;

    public PerformanceTool(ProxyServer proxy) {
        super("performance", Level.READ, "The proxy process: memory, garbage collection, CPU load, threads, uptime"
                + " and players. A proxy has no ticks or TPS; lag on a backend server is found with that server's own"
                + " performance and profile_server.", Schema.object().build());
        this.proxy = proxy;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        Duration up = Duration.ofMillis(ManagementFactory.getRuntimeMXBean().getUptime());
        return CompletableFuture.completedFuture(ToolResult.ok("Uptime " + up.toHours() + " h " + up.toMinutesPart()
                + " min, " + proxy.getPlayerCount() + " players\n" + JvmStats.describe()));
    }
}
