package sh.aki.craftmcp.mod;

import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.GameRules;

import java.util.Map;
import java.util.TreeMap;

/** The game rules of a dimension. Before 1.21.11. */
public final class Rules {

    private Rules() {
    }

    /** Every game rule by its name, as the gamerule command takes it. */
    public static Map<String, String> gameRules(ServerLevel level) {
        GameRules rules = level.getGameRules();
        Map<String, String> out = new TreeMap<>();
        RuleVisits.visit(rules, new GameRules.GameRuleTypeVisitor() {
            @Override
            public <T extends GameRules.Value<T>> void visit(GameRules.Key<T> key, GameRules.Type<T> type) {
                out.put(key.getId(), rules.getRule(key).toString());
            }
        });
        return out;
    }

    /** The game rules that matter for lag, e.g. "randomTickSpeed 3, doMobSpawning true". */
    public static String lagRules(ServerLevel level) {
        GameRules rules = level.getGameRules();
        return "randomTickSpeed " + rules.getInt(GameRules.RULE_RANDOMTICKING) + ", doMobSpawning "
                + rules.getBoolean(GameRules.RULE_DOMOBSPAWNING) + ", maxEntityCramming " + rules.getInt(GameRules.RULE_MAX_ENTITY_CRAMMING);
    }
}
