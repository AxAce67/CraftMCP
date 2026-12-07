package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import org.junit.jupiter.api.Test;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.common.ToolResult;

import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.logging.Logger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ScheduleToolsTest {

    private final List<String> ran = new CopyOnWriteArrayList<>();
    private final List<String> said = new CopyOnWriteArrayList<>();

    private final Tool fakeCommand = new SimpleTool("run_command", Level.COMMAND, "", Schema.object().build()) {
        @Override
        public Level level(JsonObject args) {
            return Schema.string(args, "command", "").startsWith("stop") ? Level.DANGEROUS : Level.COMMAND;
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            ran.add(Schema.string(args, "command", ""));
            return CompletableFuture.completedFuture(ToolResult.ok("done"));
        }
    };

    private static JsonObject args(String command, int minutes, String announce) {
        JsonObject a = new JsonObject();
        a.addProperty("command", command);
        a.addProperty("minutes", minutes);
        if (announce != null) {
            a.addProperty("announce", announce);
        }
        return a;
    }

    @Test
    void runsLaterAndWarnsPlayers() throws Exception {
        // a "minute" is 600 ms here, so warnings at 30/10/5... seconds come 300/100/50 ms before
        ScheduleTools s = new ScheduleTools(fakeCommand, said::add, Logger.getLogger("test"), 600);
        Tool schedule = s.tools().get(0);
        assertEquals(Level.DANGEROUS, schedule.level(args("stop", 1, null)));
        assertEquals(Level.COMMAND, schedule.level(args("say hi", 1, null)));
        ToolResult r = schedule.call(args("stop", 1, "Restart in {time}"), new CallContext("1", "Claude")).get();
        assertFalse(r.error(), r.text());
        assertTrue(s.tools().get(1).call(new JsonObject(), null).get().text().contains("stop"));
        Thread.sleep(1200);
        assertEquals(List.of("stop"), ran);
        assertTrue(said.contains("Restart in 30 seconds") && said.contains("Restart in 1 second"), said.toString());
        assertEquals("Nothing is scheduled.", s.tools().get(1).call(new JsonObject(), null).get().text());
        s.shutdown();
    }

    @Test
    void cancelledJobsDoNotRun() throws Exception {
        ScheduleTools s = new ScheduleTools(fakeCommand, said::add, Logger.getLogger("test"), 300);
        s.tools().get(0).call(args("say hi", 1, null), new CallContext("1", "Claude")).get();
        JsonObject id = new JsonObject();
        id.addProperty("id", 1);
        assertFalse(s.tools().get(2).call(id, null).get().error());
        Thread.sleep(600);
        assertTrue(ran.isEmpty());
        assertTrue(s.tools().get(2).call(id, null).get().error());
        s.shutdown();
    }
}
