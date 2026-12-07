package sh.aki.craftmcp.velocity.tools;

import com.google.gson.JsonObject;
import com.velocitypowered.api.proxy.Player;
import com.velocitypowered.api.proxy.ProxyServer;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

/** One player on the proxy: where they are, their connection, and whether they have a permission. */
public final class PlayerInfoTool extends SimpleTool {

    private final ProxyServer proxy;

    public PlayerInfoTool(ProxyServer proxy) {
        super("player_info", Level.READ, "Details of one player on the proxy: UUID, the server they are on, ping,"
                + " game version, client brand, the address they joined with, online mode, language, and with"
                + " permission whether they have it on the proxy.", Schema.object()
                .string("name", "The player's name or UUID.", true)
                .string("permission", "Check this permission, e.g. \"velocity.command.server\".", false)
                .build());
        this.proxy = proxy;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String name = Schema.string(args, "name", "").trim();
        String permission = Schema.string(args, "permission", "").trim();
        Optional<Player> found;
        try {
            found = proxy.getPlayer(UUID.fromString(name));
        } catch (IllegalArgumentException notUuid) {
            found = proxy.getPlayer(name);
        }
        if (found.isEmpty()) {
            return CompletableFuture.completedFuture(ToolResult.error(name + " is not on the proxy."));
        }
        Player p = found.get();
        StringBuilder s = new StringBuilder();
        s.append(p.getUsername()).append(" (").append(p.getUniqueId()).append(")\n");
        s.append("Server: ").append(p.getCurrentServer().map(c -> c.getServerInfo().getName()).orElse("(connecting)"))
                .append('\n');
        s.append("Ping ").append(p.getPing()).append(" ms, ").append(p.getProtocolVersion().getMostRecentSupportedVersion());
        String brand = p.getClientBrand();
        if (brand != null && !brand.isBlank()) {
            s.append(", client ").append(brand);
        }
        s.append('\n');
        p.getVirtualHost().ifPresent(h -> s.append("Joined with the address ").append(h.getHostString()).append('\n'));
        s.append("Online mode: ").append(p.isOnlineMode() ? "yes" : "no");
        if (p.getEffectiveLocale() != null) {
            s.append(", language ").append(p.getEffectiveLocale().toLanguageTag());
        }
        s.append('\n');
        if (!permission.isEmpty()) {
            s.append("Has ").append(permission).append(": ")
                    .append(p.getPermissionValue(permission).name().toLowerCase(Locale.ROOT)).append('\n');
        }
        return CompletableFuture.completedFuture(ToolResult.ok(s.toString().strip()));
    }
}
