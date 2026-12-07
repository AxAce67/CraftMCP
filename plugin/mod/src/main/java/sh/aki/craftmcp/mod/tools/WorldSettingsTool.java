package sh.aki.craftmcp.mod.tools;

import com.google.gson.JsonObject;
import net.minecraft.core.BlockPos;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.border.WorldBorder;
import net.minecraft.world.level.gamerules.GameRule;
import net.minecraft.world.level.gamerules.GameRules;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;
import sh.aki.craftmcp.mod.Server;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;

/** The rules and state of each dimension: game rules, difficulty, time, weather, spawn and border. */
public final class WorldSettingsTool extends SimpleTool {

    private final Server server;

    public WorldSettingsTool(Server server) {
        super("world_settings", Level.READ, "Per dimension: every game rule with its value, difficulty, hardcore,"
                + " the time of day and day count, weather, spawn point and world border. Change them with world_rule"
                + " or run_command (gamerule, difficulty, time, weather, setworldspawn, worldborder).", Schema.object()
                .string("world", "Only this dimension, e.g. minecraft:overworld (default: all).", false)
                .string("rule", "Only game rules containing this text, e.g. \"spawn\" (default: all).", false)
                .build());
        this.server = server;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String only = Schema.string(args, "world", "").trim();
        String filter = Schema.string(args, "rule", "").trim().toLowerCase(Locale.ROOT);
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
                b.append("== ").append(l.dimension().identifier()).append(" ==\n");
                b.append(String.format(Locale.ROOT, "Difficulty %s%s%n", l.getLevelData().getDifficulty().getSerializedName(),
                        l.getLevelData().isHardcore() ? " (hardcore)" : ""));
                long full = l.getDefaultClockTime();
                long time = Math.floorMod(full, 24000L);
                b.append(String.format(Locale.ROOT, "Day %d, time %d (%02d:%02d), %s%n", full / 24000, time,
                        (time / 1000 + 6) % 24, time % 1000 * 60 / 1000,
                        l.isThundering() ? "thunderstorm" : l.isRaining() ? "rain" : "clear"));
                BlockPos sp = l.getRespawnData().pos();
                WorldBorder border = l.getWorldBorder();
                b.append(String.format(Locale.ROOT, "Spawn %d %d %d, border %.0f wide around %.0f %.0f%n",
                        sp.getX(), sp.getY(), sp.getZ(), border.getSize(), border.getCenterX(), border.getCenterZ()));
                b.append("Game rules:\n");
                GameRules rules = l.getGameRules();
                rules.availableRules().sorted(Comparator.comparing(GameRule::id))
                        .filter(r -> filter.isEmpty() || r.id().toLowerCase(Locale.ROOT).contains(filter))
                        .forEach(r -> b.append("  ").append(r.id()).append(" = ").append(rules.getAsString(r)).append('\n'));
                b.append('\n');
            }
            return ToolResult.ok(b.toString().strip());
        });
    }
}
