package sh.aki.craftmcp.mod;

import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.gamerules.GameRule;
import net.minecraft.world.level.gamerules.GameRules;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.Map;

/** The game rules of a dimension. 1.21.11 and later. */
public final class Rules {

    private Rules() {
    }

    /** Every game rule by its name, as the gamerule command takes it. */
    public static Map<String, String> gameRules(ServerLevel level) {
        GameRules rules = level.getGameRules();
        Map<String, String> out = new LinkedHashMap<>();
        rules.availableRules().sorted(Comparator.comparing(GameRule::id)).forEach(r -> out.put(r.id(), rules.getAsString(r)));
        return out;
    }

    /** The game rules that matter for lag, e.g. "random_tick_speed 3, spawn_mobs true". */
    public static String lagRules(ServerLevel level) {
        GameRules rules = level.getGameRules();
        return "random_tick_speed " + rules.get(GameRules.RANDOM_TICK_SPEED) + ", spawn_mobs " + rules.get(GameRules.SPAWN_MOBS)
                + ", max_entity_cramming " + rules.get(GameRules.MAX_ENTITY_CRAMMING);
    }
}
