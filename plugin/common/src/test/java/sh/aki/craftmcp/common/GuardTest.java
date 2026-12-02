package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.EnumSet;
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

    private Guard guard(EnumSet<Level> allowed, boolean approve, int perMinute) {
        return new Guard(allowed, perMinute, (c, t, a) -> CompletableFuture.completedFuture(approve),
                new AuditLog(dir.resolve("audit.log"), Logger.getAnonymousLogger()));
    }

    private ToolResult run(Guard g, Level level) {
        return g.run(tool(level), new JsonObject(), new CallContext("id", "test")).join();
    }

    @Test
    void levelsMustBeAllowed() {
        Guard g = guard(EnumSet.of(Level.READ, Level.MODIFY), true, 100);
        assertFalse(run(g, Level.READ).error());
        assertTrue(run(g, Level.COMMAND).error());
        assertTrue(run(g, Level.COMMAND).text().contains("allowed-levels"));
        assertEquals(1, runs.get());
    }

    @Test
    void dangerousCallsNeedApproval() {
        assertTrue(run(guard(EnumSet.allOf(Level.class), false, 100), Level.DANGEROUS).error());
        assertEquals(0, runs.get());
        assertFalse(run(guard(EnumSet.allOf(Level.class), true, 100), Level.DANGEROUS).error());
        assertEquals(1, runs.get());
    }

    @Test
    void rateLimit() {
        Guard g = guard(EnumSet.of(Level.READ), true, 3);
        for (int i = 0; i < 3; i++) {
            assertFalse(run(g, Level.READ).error());
        }
        assertTrue(run(g, Level.READ).text().contains("Too many calls"));
    }

    @Test
    void everythingIsAudited() throws Exception {
        Guard g = guard(EnumSet.of(Level.READ), false, 100);
        run(g, Level.READ);
        run(g, Level.COMMAND);
        String log = Files.readString(dir.resolve("audit.log"));
        assertEquals(2, log.lines().count());
        assertTrue(log.contains("\"outcome\":\"run\""));
        assertTrue(log.contains("\"outcome\":\"not allowed\""));
    }
}
