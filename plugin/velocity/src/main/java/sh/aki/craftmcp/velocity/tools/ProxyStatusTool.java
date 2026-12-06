package sh.aki.craftmcp.velocity.tools;

import com.google.gson.JsonObject;
import com.velocitypowered.api.proxy.ProxyServer;
import com.velocitypowered.api.proxy.server.RegisteredServer;
import net.kyori.adventure.text.serializer.plain.PlainTextComponentSerializer;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.lang.management.ManagementFactory;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.TimeUnit;

/** The proxy and the servers behind it: whether each answers, its version and players. */
public final class ProxyStatusTool extends SimpleTool {

    private final ProxyServer proxy;

    public ProxyStatusTool(ProxyServer proxy) {
        super("proxy_status", Level.READ, "The Velocity proxy: version, uptime, memory, players, and every backend"
                + " server behind it with whether it answers a ping, its version, its players and the latency. Start"
                + " here. Backend servers with CraftMCP installed are separate servers in list_servers.",
                Schema.object().build());
        this.proxy = proxy;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        List<RegisteredServer> servers = new ArrayList<>(proxy.getAllServers());
        servers.sort(Comparator.comparing(s -> s.getServerInfo().getName()));
        List<CompletableFuture<String>> lines = servers.stream().map(this::describe).toList();
        return CompletableFuture.allOf(lines.toArray(CompletableFuture[]::new)).thenApply(ignored -> {
            StringBuilder s = new StringBuilder();
            Runtime rt = Runtime.getRuntime();
            long uptime = ManagementFactory.getRuntimeMXBean().getUptime() / 1000;
            s.append("Proxy: ").append(proxy.getVersion().getName()).append(' ').append(proxy.getVersion().getVersion())
                    .append(" (").append(proxy.getVersion().getVendor()).append(")\n");
            s.append("Uptime: ").append(uptime / 3600).append("h ").append(uptime % 3600 / 60).append("m\n");
            s.append(String.format(Locale.ROOT, "Memory: %d / %d MB used, %d MB max%n",
                    (rt.totalMemory() - rt.freeMemory()) >> 20, rt.totalMemory() >> 20, rt.maxMemory() >> 20));
            s.append("Players: ").append(proxy.getPlayerCount()).append(" (shown maximum ")
                    .append(proxy.getConfiguration().getShowMaxPlayers()).append("), online mode ")
                    .append(proxy.getConfiguration().isOnlineMode()).append('\n');
            s.append("Try order: ").append(String.join(", ", proxy.getConfiguration().getAttemptConnectionOrder())).append('\n');
            s.append("Servers (").append(servers.size()).append("):\n");
            lines.forEach(l -> s.append(l.join()).append('\n'));
            s.append("Plugins: ").append(proxy.getPluginManager().getPlugins().size()).append(" (see list_plugins)");
            return ToolResult.ok(s.toString());
        });
    }

    private CompletableFuture<String> describe(RegisteredServer server) {
        String name = server.getServerInfo().getName();
        int connected = server.getPlayersConnected().size();
        long start = System.nanoTime();
        return server.ping().orTimeout(3, TimeUnit.SECONDS).handle((ping, error) -> {
            String head = "  " + name + ": " + connected + " players through the proxy, ";
            if (error != null || ping == null) {
                return head + "not answering";
            }
            long ms = (System.nanoTime() - start) / 1_000_000;
            StringBuilder s = new StringBuilder(head).append("up, ").append(ping.getVersion().getName());
            ping.getPlayers().ifPresent(p -> s.append(", ").append(p.getOnline()).append('/').append(p.getMax()).append(" online"));
            s.append(", ").append(ms).append(" ms");
            String motd = PlainTextComponentSerializer.plainText().serialize(ping.getDescriptionComponent()).replaceAll("\\s+", " ").trim();
            if (!motd.isEmpty()) {
                s.append(", motd \"").append(motd.length() > 60 ? motd.substring(0, 59) + "…" : motd).append('"');
            }
            return s.toString();
        });
    }

}
