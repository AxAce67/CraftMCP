package sh.aki.craftmcp.mod.tools;

import com.google.gson.JsonObject;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.entity.Entity;
import net.minecraft.world.level.ChunkPos;
import net.minecraft.world.level.block.entity.BlockEntity;
import net.minecraft.world.level.gamerules.GameRules;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;
import sh.aki.craftmcp.mod.Server;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/** What is loaded in each dimension: entities and block entities by type, and the busiest chunks, to find lag. */
public final class WorldStatsTool extends SimpleTool {

    private final Server server;

    public WorldStatsTool(Server server) {
        super("world_stats", Level.READ, "Per dimension: loaded and ticking chunks, entities and block entities"
                + " (hoppers, chests, ...) counted by type, the chunks with the most of them (with block coordinates),"
                + " and the settings that matter for lag. Use it to find mob farms, item piles or hopper chains that"
                + " slow the server down.", Schema.object()
                .string("world", "Only this dimension, e.g. minecraft:the_nether (default: all).", false)
                .integer("top", "How many types and chunks to list (default 10, at most 30).", false)
                .build());
        this.server = server;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String only = Schema.string(args, "world", "").trim().toLowerCase(Locale.ROOT);
        int top = Math.max(1, Math.min(30, Schema.integer(args, "top", 10)));
        return server.supply(() -> {
            MinecraftServer s = server.get();
            List<ServerLevel> levels = new ArrayList<>();
            for (ServerLevel l : s.getAllLevels()) {
                if (only.isEmpty() || Dimensions.matches(l, only)) {
                    levels.add(l);
                }
            }
            if (levels.isEmpty()) {
                return ToolResult.error("No dimension " + only + ". There are: " + Dimensions.names(s));
            }
            StringBuilder b = new StringBuilder();
            for (ServerLevel l : levels) {
                Map<String, Integer> entities = new HashMap<>();
                Map<Long, int[]> chunks = new HashMap<>(); // chunk -> entities, block entities
                for (Entity e : l.getAllEntities()) {
                    entities.merge(BuiltInRegistries.ENTITY_TYPE.getKey(e.getType()).toString(), 1, Integer::sum);
                    ChunkPos c = e.chunkPosition();
                    chunks.computeIfAbsent(key(c.x(), c.z()), k -> new int[2])[0]++;
                }
                Map<String, Integer> blocks = new HashMap<>();
                int[] ticking = {0};
                l.getChunkSource().chunkMap.forEachBlockTickingChunk(chunk -> {
                    ticking[0]++;
                    ChunkPos c = chunk.getPos();
                    for (BlockEntity be : chunk.getBlockEntities().values()) {
                        var id = BuiltInRegistries.BLOCK_ENTITY_TYPE.getKey(be.getType());
                        blocks.merge(id == null ? "?" : id.toString(), 1, Integer::sum);
                        chunks.computeIfAbsent(key(c.x(), c.z()), k -> new int[2])[1]++;
                    }
                });
                int entityTotal = entities.values().stream().mapToInt(Integer::intValue).sum();
                int blockTotal = blocks.values().stream().mapToInt(Integer::intValue).sum();
                b.append("== ").append(l.dimension().identifier()).append(" ==\n");
                b.append("Loaded chunks: ").append(l.getChunkSource().getLoadedChunksCount()).append(" (ticking: ")
                        .append(ticking[0]).append("), entities: ").append(entityTotal)
                        .append(", block entities in ticking chunks: ").append(blockTotal)
                        .append(", players: ").append(l.players().size()).append('\n');
                GameRules rules = l.getGameRules();
                b.append("Difficulty ").append(l.getLevelData().getDifficulty().getSerializedName())
                        .append(", view distance ").append(s.getPlayerList().getViewDistance())
                        .append(", simulation distance ").append(s.getPlayerList().getSimulationDistance())
                        .append(", random_tick_speed ").append(rules.get(GameRules.RANDOM_TICK_SPEED))
                        .append(", spawn_mobs ").append(rules.get(GameRules.SPAWN_MOBS))
                        .append(", max_entity_cramming ").append(rules.get(GameRules.MAX_ENTITY_CRAMMING))
                        .append(", world border ").append(Math.round(l.getWorldBorder().getSize())).append('\n');
                appendTop(b, "Entities by type", entities, top);
                appendTop(b, "Block entities by type", blocks, top);
                List<Map.Entry<Long, int[]>> busiest = new ArrayList<>(chunks.entrySet());
                busiest.sort(Comparator.comparingInt((Map.Entry<Long, int[]> e) -> e.getValue()[0] + e.getValue()[1]).reversed());
                if (!busiest.isEmpty()) {
                    b.append("Busiest chunks (block x/z of the chunk corner):\n");
                    for (Map.Entry<Long, int[]> e : busiest.subList(0, Math.min(top, busiest.size()))) {
                        int x = (int) (e.getKey() >> 32);
                        int z = (int) (long) e.getKey();
                        b.append(String.format(Locale.ROOT, "  x %d, z %d: %d entities, %d block entities%n",
                                x << 4, z << 4, e.getValue()[0], e.getValue()[1]));
                    }
                }
                b.append('\n');
            }
            return ToolResult.ok(b.toString().strip());
        });
    }

    private static long key(int x, int z) {
        return ((long) x << 32) | (z & 0xffffffffL);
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
