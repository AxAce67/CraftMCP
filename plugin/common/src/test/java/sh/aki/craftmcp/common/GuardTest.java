package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.logging.Logger;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GuardTest {

    @TempDir
    Path dir;

    private final AtomicInteger runs = new AtomicInteger();

    private Tool tool(Level level) {
        return new Tool() {
            public String name() {
                return "t";
            }

            public String description() {
                return "";
            }

            public JsonObject schema() {
                return Schema.object().build();
            }

            public Level level() {
                return level;
            }

            public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
                runs.incrementAndGet();
                return CompletableFuture.completedFuture(ToolResult.ok("done"));
            }
        };
    }

    private final AtomicInteger asked = new AtomicInteger();

    private Guard guard(Mode mode, Mode max, boolean approve, int perMinute) {
        return new Guard(mode, max, perMinute, (c, t, a) -> {
            asked.incrementAndGet();
            return CompletableFuture.completedFuture(approve);
        }, new AuditLog(dir.resolve("audit.log"), Logger.getAnonymousLogger()));
    }

    private Guard guard(Mode mode, boolean approve, int perMinute) {
        return guard(mode, Mode.AUTO, approve, perMinute);
    }

    private ToolResult run(Guard g, Level level) {
        return g.run(tool(level), new JsonObject(), new CallContext("id", "test")).join();
    }

    @Test
    void readModeOnlyLooks() {
        Guard g = guard(Mode.READ, true, 100);
        assertFalse(run(g, Level.READ).error());
        assertTrue(run(g, Level.MODIFY).error());
        assertTrue(run(g, Level.COMMAND).text().contains("dashboard"));
        assertEquals(1, runs.get());
        assertEquals(0, asked.get());
    }

    @Test
    void eachModeAsksForWhatItShould() {
        // ask: commands and dangerous calls wait; auto: only dangerous ones; full: nothing.
        int[][] expected = {{0, 0, 1, 1}, {0, 0, 0, 1}, {0, 0, 0, 0}};
        Mode[] modes = {Mode.ASK, Mode.AUTO, Mode.FULL};
        for (int m = 0; m < modes.length; m++) {
            for (Level level : Level.values()) {
                asked.set(0);
                assertFalse(run(guard(modes[m], Mode.FULL, true, 100), level).error(), modes[m] + " " + level);
                assertEquals(expected[m][level.ordinal()], asked.get(), modes[m] + " " + level);
            }
        }
    }

    @Test
    void aDeniedApprovalRunsNothing() {
        assertTrue(run(guard(Mode.AUTO, false, 100), Level.DANGEROUS).error());
        assertEquals(0, runs.get());
        assertFalse(run(guard(Mode.AUTO, true, 100), Level.DANGEROUS).error());
        assertEquals(1, runs.get());
    }

    @Test
    void theDashboardCannotGoAboveTheMax() {
        Guard g = guard(Mode.ASK, Mode.AUTO, true, 100);
        assertEquals(Mode.AUTO, g.choose(Mode.FULL));
        assertEquals(Mode.READ, g.choose(Mode.READ));
        assertTrue(run(g, Level.MODIFY).error());
        assertEquals(Mode.ASK, g.choose(null));
        // A higher mode set in config.yml raises the max with it.
        assertEquals(Mode.FULL, guard(Mode.FULL, Mode.AUTO, true, 100).max());
    }

    @Test
    void rateLimit() {
        Guard g = guard(Mode.READ, true, 3);
        for (int i = 0; i < 3; i++) {
            assertFalse(run(g, Level.READ).error());
        }
        assertTrue(run(g, Level.READ).text().contains("Too many calls"));
    }

    @Test
    void everythingIsAudited() throws Exception {
        Guard g = guard(Mode.READ, false, 100);
        run(g, Level.READ);
        run(g, Level.COMMAND);
        String log = Files.readString(dir.resolve("audit.log"));
        assertEquals(2, log.lines().count());
        assertTrue(log.contains("\"outcome\":\"run\""));
        assertTrue(log.contains("\"outcome\":\"not allowed\""));
    }
}
