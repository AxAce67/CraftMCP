package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.entity.Player;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.util.Locale;
import java.util.concurrent.CompletableFuture;

public final class PlayersTool extends BaseTool {

    private final Plugin plugin;

    public PlayersTool(Plugin plugin) {
        super("list_players", Level.READ, "Online players with world, position, game mode, health, operator status and"
                + " ping.", Schema.object().build());
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        return onMain(plugin, () -> {
            if (Bukkit.getOnlinePlayers().isEmpty()) {
                return ToolResult.ok("Nobody is online.");
            }
            StringBuilder s = new StringBuilder();
            for (Player p : Bukkit.getOnlinePlayers()) {
                Location l = p.getLocation();
                s.append(String.format(Locale.ROOT, "%s: %s %d %d %d, %s, health %.0f/20, %sping %d ms%n", p.getName(),
                        l.getWorld().getName(), l.getBlockX(), l.getBlockY(), l.getBlockZ(),
                        p.getGameMode().name().toLowerCase(Locale.ROOT), p.getHealth(), p.isOp() ? "operator, " : "",
                        p.getPing()));
            }
            return ToolResult.ok(s.toString().strip());
        });
    }
}
