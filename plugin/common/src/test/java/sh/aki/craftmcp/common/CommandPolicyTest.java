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
                "execute as @a run kill @s", "whitelist off", "kill @e", "reload confirm",
                "co rollback u:Steve t:1h", "/CO RB t:5m", "coreprotect:co purge t:30d", "core restore u:x"}) {
            assertTrue(policy.isDangerous(c), c);
        }
        for (String c : new String[]{"time set day", "weather clear", "say hi", "list", "tps", "give Steve bread",
                "co lookup u:Steve", "co inspect", "co", "cooldown rollback"}) {
            assertFalse(policy.isDangerous(c), c);
        }
    }

    @Test
    void someCommandsAreAlwaysDangerous() {
        CommandPolicy empty = new CommandPolicy(java.util.List.of());
        for (String c : new String[]{"op Steve", "/minecraft:op Steve", "sudo Steve c:op me", "essentials:sudo Steve hi",
                "lpv user x permission set *", "function foo:bar", "shutdown", "velocity reload", "stop"}) {
            assertTrue(empty.isDangerous(c), c);
        }
        assertFalse(empty.isDangerous("say hi"));
        assertFalse(empty.isDangerous("velocity version"));
    }

    /** What the server would run is what is judged, whatever stands before the command. */
    @Test
    void spacesAndSlashesHideNothing() {
        for (String c : new String[]{"/ op x", "/ minecraft:op x", " / stop", "/ / op x", "/\top x", "op\tx", "op\u00a0x",
                "\u00a0op x", "/\nstop", "// op x", "/ co  rollback u:x", "co\trollback u:x"}) {
            assertTrue(policy.isDangerous(c), c);
        }
        assertEquals("op x", CommandPolicy.clean("/ / op x "));
        assertEquals("//set stone", CommandPolicy.clean(" //set stone"));
        assertEquals("say a  b", CommandPolicy.clean("/say a  b"));
        assertFalse(policy.isDangerous("/ say hi"));
    }
}
