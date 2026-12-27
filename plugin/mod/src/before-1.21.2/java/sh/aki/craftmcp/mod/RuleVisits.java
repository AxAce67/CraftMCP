package sh.aki.craftmcp.mod;

import net.minecraft.world.level.GameRules;

/** Goes through all game rules. Before 1.21.2: a static method. */
final class RuleVisits {

    private RuleVisits() {
    }

    static void visit(GameRules rules, GameRules.GameRuleTypeVisitor visitor) {
        GameRules.visitGameRuleTypes(visitor);
    }
}
