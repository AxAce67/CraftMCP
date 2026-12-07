package sh.aki.craftmcp.velocity.tools;

import com.google.gson.JsonObject;
import com.velocitypowered.api.proxy.Player;
import com.velocitypowered.api.proxy.ProxyServer;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.util.Comparator;
import java.util.List;
import java.util.concurrent.CompletableFuture;

/** Players on the proxy and which server each is on. */
public final class PlayersTool extends SimpleTool {

    private final ProxyServer proxy;

    public PlayersTool(ProxyServer proxy) {
        super("list_players", Level.READ, "Players on the proxy: the server each is on, their ping, game version and"
                + " client brand.", Schema.object()
                .string("backend", "Only players on this backend server.", false)
                .build());
        this.proxy = proxy;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String only = Schema.string(args, "backend", "").trim();
        List<Player> players = proxy.getAllPlayers().stream()
                .filter(p -> only.isEmpty() || p.getCurrentServer().map(c -> c.getServerInfo().getName().equalsIgnoreCase(only)).orElse(false))
                .sorted(Comparator.comparing(Player::getUsername, String.CASE_INSENSITIVE_ORDER))
                .toList();
        if (players.isEmpty()) {
            return CompletableFuture.completedFuture(ToolResult.ok(only.isEmpty() ? "Nobody is online." : "Nobody is on " + only + "."));
        }
        StringBuilder s = new StringBuilder(players.size() + " players:\n");
        for (Player p : players) {
            s.append("  ").append(p.getUsername()).append(": ")
                    .append(p.getCurrentServer().map(c -> c.getServerInfo().getName()).orElse("(connecting)"))
                    .append(", ping ").append(p.getPing()).append(" ms, ")
                    .append(p.getProtocolVersion().getMostRecentSupportedVersion());
            String brand = p.getClientBrand();
            if (brand != null && !brand.isBlank()) {
                s.append(", ").append(brand);
            }
            s.append('\n');
        }
        return CompletableFuture.completedFuture(ToolResult.ok(s.toString().trim()));
    }
}
