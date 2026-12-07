package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.BlockLog;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.io.IOException;
import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.function.Function;

/**
 * block_history from CraftMCP's own block log, with the same arguments as the CoreProtect one, for servers that do
 * not have CoreProtect.
 */
public final class BlockLogTool extends SimpleTool {

    /** A place in a world, in block coordinates. */
    public record Place(String world, int x, int y, int z) {
    }

    private final BlockLog log;
    private final Function<String, CompletableFuture<Place>> whereIs;
    private final Function<String, String> worldName;

    /**
     * @param whereIs   where an online player stands, or null when they are not online (completed on any thread)
     * @param worldName the log's name of a world as given by the AI ("" for the main one), or null when there is none
     */
    public BlockLogTool(BlockLog log, Function<String, CompletableFuture<Place>> whereIs, Function<String, String> worldName) {
        super("block_history", Level.READ, "Looks up who broke, placed or used (chests, doors, ...) which blocks,"
                + " where and when, from CraftMCP's own block log (players only; kept " + log.keepDays() + " days), to"
                + " investigate griefing. Give a player, a place (near a player or coordinates with a radius), or"
                + " both. Undo damage by putting the area back with restore_world.", Schema.object()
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
        this.log = log;
        this.whereIs = whereIs;
        this.worldName = worldName;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String player = Schema.string(args, "player", "").trim();
        String near = Schema.string(args, "near", "").trim();
        int radius = Math.max(1, Math.min(50, Schema.integer(args, "radius", 10)));
        int hours = Math.max(1, Math.min(24 * 30, Schema.integer(args, "hours", 24)));
        int limit = Math.max(1, Math.min(200, Schema.integer(args, "limit", 50)));
        List<BlockLog.Action> actions = switch (Schema.string(args, "action", "all").toLowerCase(Locale.ROOT)) {
            case "break" -> List.of(BlockLog.Action.BREAK);
            case "place" -> List.of(BlockLog.Action.PLACE);
            case "use" -> List.of(BlockLog.Action.USE);
            case "all" -> List.of(BlockLog.Action.values());
            default -> null;
        };
        if (actions == null) {
            return done(ToolResult.error("action must be break, place, use or all"));
        }
        CompletableFuture<Place> place;
        if (!near.isEmpty()) {
            place = whereIs.apply(near);
        } else if (args.has("x") && args.has("y") && args.has("z")) {
            String w = worldName.apply(Schema.string(args, "world", "").trim());
            if (w == null) {
                return done(ToolResult.error("No such world."));
            }
            place = CompletableFuture.completedFuture(new Place(w, Schema.integer(args, "x", 0),
                    Schema.integer(args, "y", 0), Schema.integer(args, "z", 0)));
        } else if (player.isEmpty()) {
            return done(ToolResult.error("Give a player, a place (near, or x/y/z), or both."));
        } else {
            place = CompletableFuture.completedFuture(null);
        }
        return place.thenCompose(where -> offMain(() -> {
            if (where == null && !near.isEmpty()) {
                return ToolResult.error(near + " is not online.");
            }
            long since = System.currentTimeMillis() - hours * 3_600_000L;
            BlockLog.Query q = new BlockLog.Query(player.isEmpty() ? null : player, where == null ? null : where.world(),
                    where == null ? null : where.x(), where == null ? null : where.y(), where == null ? null : where.z(),
                    radius, since, actions);
            BlockLog.Result r;
            try {
                r = log.find(q, limit);
            } catch (IOException e) {
                return ToolResult.error("Could not read the block log: " + e.getMessage());
            }
            if (r.total() == 0) {
                return ToolResult.ok("No records" + (player.isEmpty() ? "" : " for " + player)
                        + (where == null ? "" : String.format(Locale.ROOT, " within %d blocks of %s %d %d %d", radius,
                        where.world(), where.x(), where.y(), where.z())) + " in the last " + hours + " hours.");
            }
            StringBuilder s = new StringBuilder();
            s.append(r.total()).append(" records").append(r.total() > limit ? ", newest " + limit : "").append(":\n");
            Map<String, Integer> byPlayer = new HashMap<>();
            for (BlockLog.Entry e : r.entries()) {
                byPlayer.merge(e.player(), 1, Integer::sum);
                s.append(String.format(Locale.ROOT, "  %s  %s %s %s at %s %d %d %d%n",
                        Instant.ofEpochMilli(e.time()).toString().substring(0, 16).replace('T', ' '),
                        e.player(), e.action().verb, e.block(), e.world(), e.x(), e.y(), e.z()));
            }
            s.append(r.total() > limit ? "By player (in these): " : "By player: ");
            byPlayer.entrySet().stream().sorted(Map.Entry.<String, Integer>comparingByValue().reversed())
                    .forEach(e -> s.append(e.getKey()).append(' ').append(e.getValue()).append(", "));
            s.setLength(s.length() - 2);
            s.append("\nTimes are UTC.");
            return ToolResult.ok(s.toString());
        }));
    }

    private static CompletableFuture<ToolResult> done(ToolResult r) {
        return CompletableFuture.completedFuture(r);
    }
}
