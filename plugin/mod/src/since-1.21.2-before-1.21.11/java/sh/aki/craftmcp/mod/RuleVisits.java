package sh.aki.craftmcp.mod;

import net.minecraft.world.level.GameRules;

/** Goes through all game rules. 1.21.2 and later, until the rules were rebuilt in 1.21.11. */
final class RuleVisits {

    private RuleVisits() {
    }

    static void visit(GameRules rules, GameRules.GameRuleTypeVisitor visitor) {
        rules.visitGameRuleTypes(visitor);
    }
}
