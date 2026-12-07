package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import net.coreprotect.CoreProtect;
import net.coreprotect.CoreProtectAPI;
import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.World;
import org.bukkit.entity.Player;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.time.Instant;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/** Who broke, placed or used which blocks, from CoreProtect's records. Only registered when CoreProtect is installed. */
public final class BlockHistoryTool extends BaseTool {

    private static final int MAX_HOURS = 24 * 30;

    private final Plugin plugin;

    public BlockHistoryTool(Plugin plugin) {
        super("block_history", Level.READ, "Looks up CoreProtect's records to investigate griefing: who broke, placed"
                + " or used (chests, doors, ...) which blocks, where and when. Give a player, a place (near a player or"
                + " coordinates with a radius), or both. Undo damage with run_command \"co rollback ...\" (needs"
                + " approval).", Schema.object()
                .string("player", "Only what this player did.", false)
                .string("near", "Around where this online player is standing.", false)
                .integer("x", "Around this block x (with y and z).", false)
                .integer("y", "Block y.", false)
                .integer("z", "Block z.", false)
                .string("world", "The world of x/y/z (default: the main world).", false)
                .integer("radius", "Blocks around the place (default 10, at most 50).", false)
                .integer("hours", "How far back (default 24, at most 720).", false)
                .string("action", "break, place, use or all (default).", false)
                .integer("limit", "How many records, newest first (default 50, at most 200).", false)
                .build());
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String player = Schema.string(args, "player", "").trim();
        String near = Schema.string(args, "near", "").trim();
        int radius = Math.max(1, Math.min(50, Schema.integer(args, "radius", 10)));
        int hours = Math.max(1, Math.min(MAX_HOURS, Schema.integer(args, "hours", 24)));
        int limit = Math.max(1, Math.min(200, Schema.integer(args, "limit", 50)));
        String action = Schema.string(args, "action", "all").toLowerCase(Locale.ROOT);
        List<Integer> actions = switch (action) {
            case "break" -> List.of(0);
            case "place" -> List.of(1);
            case "use" -> List.of(2);
            case "all" -> List.of(0, 1, 2);
            default -> null;
        };
        if (actions == null) {
            return CompletableFuture.completedFuture(ToolResult.error("action must be break, place, use or all"));
        }
        return onMain(plugin, () -> {
            if (!near.isEmpty()) {
                Player p = Bukkit.getPlayerExact(near);
                return p == null ? null : p.getLocation();
            }
            if (args.has("x") && args.has("y") && args.has("z")) {
                String w = Schema.string(args, "world", "");
                World world = w.isEmpty() ? Bukkit.getWorlds().get(0) : Bukkit.getWorld(w);
                return world == null ? null : new Location(world, Schema.integer(args, "x", 0),
                        Schema.integer(args, "y", 0), Schema.integer(args, "z", 0));
            }
            return new Location(null, 0, 0, 0); // no place given
        }).thenCompose(where -> offMain(() -> {
            if (where == null) {
                return ToolResult.error(!near.isEmpty() ? near + " is not online." : "No such world.");
            }
            Location location = where.getWorld() == null ? null : where;
            if (location == null && player.isEmpty()) {
                return ToolResult.error("Give a player, a place (near, or x/y/z), or both.");
            }
            CoreProtectAPI api = api();
            if (api == null) {
                return ToolResult.error("CoreProtect is not running.");
            }
            // CoreProtect changes the lists it is given, so they must be mutable
            List<String[]> rows = api.performLookup(hours * 3600, player.isEmpty() ? null : new ArrayList<>(List.of(player)),
                    null, null, null, new ArrayList<>(actions), location == null ? 0 : radius, location);
            if (rows == null || rows.isEmpty()) {
                return ToolResult.ok("No records" + (player.isEmpty() ? "" : " for " + player)
                        + (location == null ? "" : String.format(Locale.ROOT, " within %d blocks of %s %d %d %d", radius,
                        location.getWorld().getName(), location.getBlockX(), location.getBlockY(), location.getBlockZ()))
                        + " in the last " + hours + " hours.");
            }
            StringBuilder s = new StringBuilder();
            s.append(rows.size()).append(" records").append(rows.size() > limit ? ", newest " + limit : "").append(":\n");
            Map<String, Integer> byPlayer = new HashMap<>();
            for (String[] row : rows) {
                byPlayer.merge(api.parseResult(row).getPlayer(), 1, Integer::sum);
            }
            for (String[] row : rows.subList(0, Math.min(limit, rows.size()))) {
                CoreProtectAPI.ParseResult r = api.parseResult(row);
                s.append(String.format(Locale.ROOT, "  %s  %s %s %s at %s %d %d %d%s%n",
                        Instant.ofEpochMilli(r.getTimestamp()).toString().substring(0, 16).replace('T', ' '),
                        r.getPlayer(), verb(r.getActionId()), r.getType().name().toLowerCase(Locale.ROOT),
                        r.worldName(), r.getX(), r.getY(), r.getZ(), r.isRolledBack() ? " (rolled back)" : ""));
            }
            s.append("By player: ");
            byPlayer.entrySet().stream().sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                    .forEach(e -> s.append(e.getKey()).append(' ').append(e.getValue()).append(", "));
            s.setLength(s.length() - 2);
            s.append("\nTimes are UTC.");
            return ToolResult.ok(s.toString());
        }));
    }

    private static String verb(int action) {
        return switch (action) {
            case 0 -> "broke";
            case 1 -> "placed";
            case 2 -> "used";
            default -> "did " + action + " to";
        };
    }

    private static CoreProtectAPI api() {
        Plugin p = Bukkit.getPluginManager().getPlugin("CoreProtect");
        if (!(p instanceof CoreProtect cp) || !p.isEnabled()) {
            return null;
        }
        CoreProtectAPI api = cp.getAPI();
        return api.isEnabled() ? api : null;
    }
}
