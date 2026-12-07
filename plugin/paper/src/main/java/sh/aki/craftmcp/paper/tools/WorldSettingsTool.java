package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import org.bukkit.Bukkit;
import org.bukkit.GameRule;
import org.bukkit.Location;
import org.bukkit.World;
import org.bukkit.WorldBorder;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;

/** The rules and state of each world: game rules, difficulty, time, weather, spawn and border. */
public final class WorldSettingsTool extends BaseTool {

    private final Plugin plugin;

    public WorldSettingsTool(Plugin plugin) {
        super("world_settings", Level.READ, "Per world: every game rule with its value, difficulty, hardcore, PvP, the"
                + " time of day and day count, weather, spawn point and world border. Change them with run_command"
                + " (gamerule, difficulty, time, weather, setworldspawn, worldborder).", Schema.object()
                .string("world", "Only this world (default: all).", false)
                .string("rule", "Only game rules containing this text, e.g. \"spawn\" (default: all).", false)
                .build());
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String only = Schema.string(args, "world", "").trim();
        String filter = Schema.string(args, "rule", "").trim().toLowerCase(Locale.ROOT);
        return onMain(plugin, () -> {
            List<World> worlds = Bukkit.getWorlds().stream()
                    .filter(w -> only.isEmpty() || w.getName().equalsIgnoreCase(only)).toList();
            if (worlds.isEmpty()) {
                return ToolResult.error("No world named " + only + ".");
            }
            StringBuilder s = new StringBuilder();
            for (World w : worlds) {
                s.append("== ").append(w.getName()).append(" (").append(w.getEnvironment().name().toLowerCase(Locale.ROOT))
                        .append(") ==\n");
                long time = w.getTime();
                s.append(String.format(Locale.ROOT, "Difficulty %s%s, PvP %s%n",
                        w.getDifficulty().name().toLowerCase(Locale.ROOT), w.isHardcore() ? " (hardcore)" : "",
                        w.getPVP() ? "on" : "off"));
                s.append(String.format(Locale.ROOT, "Day %d, time %d (%02d:%02d), %s%n", w.getFullTime() / 24000, time,
                        (time / 1000 + 6) % 24, time % 1000 * 60 / 1000,
                        w.isThundering() ? "thunderstorm" : w.hasStorm() ? "rain" : "clear"));
                Location sp = w.getSpawnLocation();
                WorldBorder b = w.getWorldBorder();
                s.append(String.format(Locale.ROOT, "Spawn %d %d %d, border %.0f wide around %.0f %.0f%n",
                        sp.getBlockX(), sp.getBlockY(), sp.getBlockZ(), b.getSize(), b.getCenter().getX(),
                        b.getCenter().getZ()));
                s.append("Game rules:\n");
                Arrays.stream(w.getGameRules()).sorted(String.CASE_INSENSITIVE_ORDER)
                        .filter(n -> filter.isEmpty() || n.toLowerCase(Locale.ROOT).contains(filter))
                        .forEach(n -> {
                            GameRule<?> rule = GameRule.getByName(n);
                            if (rule != null) {
                                s.append("  ").append(n).append(" = ").append(w.getGameRuleValue(rule)).append('\n');
                            }
                        });
                s.append('\n');
            }
            return ToolResult.ok(s.toString().strip());
        });
    }
}
