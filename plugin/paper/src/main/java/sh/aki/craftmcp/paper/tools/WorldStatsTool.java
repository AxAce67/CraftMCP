package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import org.bukkit.Bukkit;
import org.bukkit.Chunk;
import org.bukkit.GameRule;
import org.bukkit.World;
import org.bukkit.block.BlockState;
import org.bukkit.entity.Entity;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/** What is loaded in each world: entities and block entities by type, and the busiest chunks, to find lag. */
public final class WorldStatsTool extends BaseTool {

    private final Plugin plugin;

    public WorldStatsTool(Plugin plugin) {
        super("world_stats", Level.READ, "Per world: loaded chunks, entities and block entities (hoppers, chests, ...)"
                + " counted by type, the chunks with the most of them (with block coordinates), and the settings that"
                + " matter for lag. Use it to find mob farms, item piles or hopper chains that slow the server down.",
                Schema.object()
                        .string("world", "Only this world (default: all).", false)
                        .integer("top", "How many types and chunks to list (default 10, at most 30).", false)
                        .build());
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String only = Schema.string(args, "world", "").trim();
        int top = Math.max(1, Math.min(30, Schema.integer(args, "top", 10)));
        return onMain(plugin, () -> {
            List<World> worlds = Bukkit.getWorlds().stream()
                    .filter(w -> only.isEmpty() || w.getName().equalsIgnoreCase(only)).toList();
            if (worlds.isEmpty()) {
                return ToolResult.error("No world named " + only + ".");
            }
            StringBuilder s = new StringBuilder();
            for (World w : worlds) {
                Map<String, Integer> entities = new HashMap<>();
                Map<String, Integer> blocks = new HashMap<>();
                List<int[]> chunks = new ArrayList<>(); // x, z, entities, block entities
                Chunk[] loaded = w.getLoadedChunks();
                for (Chunk c : loaded) {
                    Entity[] es = c.getEntities();
                    for (Entity e : es) {
                        entities.merge(e.getType().name().toLowerCase(Locale.ROOT), 1, Integer::sum);
                    }
                    BlockState[] bs = c.getTileEntities(false);
                    for (BlockState b : bs) {
                        blocks.merge(b.getType().name().toLowerCase(Locale.ROOT), 1, Integer::sum);
                    }
                    if (es.length + bs.length > 0) {
                        chunks.add(new int[]{c.getX(), c.getZ(), es.length, bs.length});
                    }
                }
                int entityTotal = entities.values().stream().mapToInt(Integer::intValue).sum();
                int blockTotal = blocks.values().stream().mapToInt(Integer::intValue).sum();
                s.append("== ").append(w.getName()).append(" (").append(w.getEnvironment().name().toLowerCase(Locale.ROOT))
                        .append(") ==\n");
                s.append("Loaded chunks: ").append(loaded.length).append(", entities: ").append(entityTotal)
                        .append(", block entities: ").append(blockTotal).append(", players: ").append(w.getPlayerCount()).append('\n');
                s.append("Difficulty ").append(w.getDifficulty().name().toLowerCase(Locale.ROOT))
                        .append(", view distance ").append(w.getViewDistance())
                        .append(", simulation distance ").append(w.getSimulationDistance())
                        .append(", randomTickSpeed ").append(w.getGameRuleValue(GameRule.RANDOM_TICK_SPEED))
                        .append(", doMobSpawning ").append(w.getGameRuleValue(GameRule.DO_MOB_SPAWNING))
                        .append(", world border ").append(Math.round(w.getWorldBorder().getSize())).append('\n');
                appendTop(s, "Entities by type", entities, top);
                appendTop(s, "Block entities by type", blocks, top);
                chunks.sort(Comparator.comparingInt((int[] c) -> c[2] + c[3]).reversed());
                if (!chunks.isEmpty()) {
                    s.append("Busiest chunks (block x/z of the chunk corner):\n");
                    for (int[] c : chunks.subList(0, Math.min(top, chunks.size()))) {
                        s.append(String.format(Locale.ROOT, "  x %d, z %d: %d entities, %d block entities%n",
                                c[0] << 4, c[1] << 4, c[2], c[3]));
                    }
                }
                s.append('\n');
            }
            return ToolResult.ok(s.toString().trim());
        });
    }

    private static void appendTop(StringBuilder s, String title, Map<String, Integer> counts, int top) {
        if (counts.isEmpty()) {
            return;
        }
        s.append(title).append(":\n");
        counts.entrySet().stream().sorted(Map.Entry.<String, Integer>comparingByValue().reversed()).limit(top)
                .forEach(e -> s.append("  ").append(e.getKey()).append(": ").append(e.getValue()).append('\n'));
    }
}
