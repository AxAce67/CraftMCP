package sh.aki.craftmcp.common;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class CommandPolicyTest {

    private final CommandPolicy policy = new CommandPolicy(CommandPolicy.DEFAULT_DANGEROUS);

    @Test
    void labels() {
        assertEquals("op", CommandPolicy.label("/op Steve"));
        assertEquals("minecraft:op", CommandPolicy.label("minecraft:op Steve"));
        assertEquals("//set", CommandPolicy.label("//set stone"));
        assertEquals("time", CommandPolicy.label("  time set day "));
    }

    @Test
    void dangerousCommands() {
        for (String c : new String[]{"op Steve", "/stop", "minecraft:op x", "LP user x permission set *", "//set tnt",
                "execute as @a run kill @s", "whitelist off", "kill @e", "reload confirm"}) {
            assertTrue(policy.isDangerous(c), c);
        }
        for (String c : new String[]{"time set day", "weather clear", "say hi", "list", "tps", "give Steve bread"}) {
            assertFalse(policy.isDangerous(c), c);
        }
    }
}
