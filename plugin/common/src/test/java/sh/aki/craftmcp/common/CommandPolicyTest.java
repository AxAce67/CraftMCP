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

    /** The AI may read the number of its own request in the log. */
    @Test
    void theAiCannotAnswerItsOwnRequests() {
        CommandPolicy empty = new CommandPolicy(java.util.List.of());
        for (String c : new String[]{"craftmcp approve 1234", "cmcp approve 1234", "craftmcp:cmcp deny 1", "/cmcp pair"}) {
            assertTrue(empty.isDangerous(c), c);
        }
    }

    @Test
    void commandsInsideOthers() {
        for (String c : new String[]{"return run op Alex", "worldedit:/set stone", "data merge block 0 0 0 {Command:\"op x\"}",
                "tellraw @a {\"text\":\"x\",\"clickEvent\":{\"action\":\"run_command\",\"value\":\"/op x\"}}",
                "tellraw @a {\"text\":\"x\",\"clickEvent\":{\"action\":\"run\\u005fcommand\",\"value\":\"/op x\"}}",
                "summon falling_block ~ ~ ~ {BlockState:{Name:command_block}}", "worldborder set 1"}) {
            assertTrue(policy.isDangerous(c), c);
        }
        for (String c : new String[]{"data get entity Steve", "datapack list", "worldborder get", "tellraw @a {\"text\":\"hi\"}"}) {
            assertFalse(policy.isDangerous(c), c);
        }
    }

    @Test
    void aliasesAreJudgedByWhatTheyRun() {
        java.util.Map<String, java.util.List<String>> names = java.util.Map.of(
                "makeop", java.util.List.of("makeop", "minecraft:op $1"), "do", java.util.List.of("$1-"),
                "eban", java.util.List.of("ban"), "hello", java.util.List.of("say hi", "say $$1"),
                "undo", java.util.List.of("co $1 u:x"), "a", java.util.List.of("b $1-"), "b", java.util.List.of("a $1-"),
                "say", java.util.List.of("say"));
        CommandPolicy p = new CommandPolicy(CommandPolicy.DEFAULT_DANGEROUS, l -> names.getOrDefault(l, java.util.List.of()));
        for (String c : new String[]{"makeop Bob", "do stop", "eban x", "undo rollback", "a x"}) {
            assertTrue(p.isDangerous(c), c);
        }
        for (String c : new String[]{"hello x", "do say hi", "undo lookup", "say op"}) {
            assertFalse(p.isDangerous(c), c);
        }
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
