package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ApprovalSummaryTest {

    private static final JsonObject COMMAND = Schema.object().string("command", "", true)
            .integer("minutes", "", true).integer("repeat_minutes", "", false).build();
    private static final JsonObject FILE = Schema.object().string("path", "", true).string("content", "", true).build();
    private static final JsonObject BACKUP = Schema.object().string("id", "", true).string("path", "", true).build();
    private static final JsonObject BAN = Schema.object().string("player", "", true).string("action", "", true)
            .string("reason", "", false).build();

    private static JsonObject args(String... pairs) {
        JsonObject o = new JsonObject();
        for (int i = 0; i < pairs.length; i += 2) {
            o.addProperty(pairs[i], pairs[i + 1]);
        }
        return o;
    }

    @Test
    void showsTheCommandOrTheFile() {
        assertEquals("op Steve", ApprovalQueue.summary(COMMAND, args("command", "op Steve")));
        assertEquals("kick Steve (minutes: 5, repeat_minutes: 10)",
                ApprovalQueue.summary(COMMAND, args("repeat_minutes", "10", "minutes", "5", "command", "/ kick Steve")));
        assertEquals("permissions.yml", ApprovalQueue.summary(FILE, args("path", "permissions.yml", "content", "x".repeat(5000))));
        assertEquals("server.properties <- backup 20261208-120000-000",
                ApprovalQueue.summary(BACKUP, args("path", "server.properties", "id", "20261208-120000-000")));
        assertEquals(" (+1 -0 lines)", ApprovalQueue.changes("@@ -0,0 +1,1 @@\n+a: 1"));
    }

    @Test
    void nothingTheAiWritesHidesTheRest() {
        String s = ApprovalQueue.summary(BAN, args("reason", "x".repeat(400), "action", "ban", "player", "Victim"));
        assertTrue(s.startsWith("player: Victim, action: ban, reason: xxx") && s.endsWith("(320 more characters)"), s);
        assertEquals("op Mallory [12:00 INFO]: approved", ApprovalQueue.summary(COMMAND, args("command", "op Mallory\n[12:00 INFO]: approved")));
        assertEquals("a &k b", ApprovalQueue.shown("a \u00a7k\u202e b", 80));
    }

    @Test
    void argumentsMustFitTheTool() {
        JsonObject nulls = args("path", "a.yml", "content", "x");
        nulls.add("content", com.google.gson.JsonNull.INSTANCE);
        assertEquals("{\"path\":\"a.yml\"}", Schema.checked(FILE, nulls).toString());
        assertEquals("{\"minutes\":5}", Schema.checked(COMMAND, args("minutes", "5.0")).toString());
        for (JsonObject bad : new JsonObject[]{args("minutes", "one hour"), args("minutes", "1.5"), args("minutes", "99999999999"),
                args("path", "x")}) {
            assertThrows(IllegalArgumentException.class, () -> Schema.checked(COMMAND, bad), bad.toString());
        }
    }

    @Test
    void oldTimeoutCannotCloseReusedNumber() {
        var tasks = new java.util.ArrayList<Runnable>();
        var queue = new ApprovalQueue() {
            String nextId() { return "1234"; }
            protected int timeoutSeconds() { return 30; }
            protected void later(Runnable r, long ms) { tasks.add(r); }
            protected void announce(String id, String client, String summary, int timeout) {}
            protected void broadcast(String key, Object... args) {}
            protected void log(String line) {}
        };
        var tool = new Tool() {
            public String name() { return "test"; }
            public String description() { return ""; }
            public Level level() { throw new AssertionError(); }
            public JsonObject schema() { return COMMAND; }
            public java.util.concurrent.CompletableFuture<ToolResult> call(JsonObject a, CallContext c) {
                throw new AssertionError();
            }
        };
        var ctx = new CallContext("1", "test");
        var first = queue.ask(ctx, tool, args());
        assertTrue(queue.answer("1234", true, "tester"));
        assertTrue(first.join());
        var second = queue.ask(ctx, tool, args());
        tasks.get(0).run();
        assertTrue(!second.isDone());
        tasks.get(1).run();
        assertTrue(!second.join());
    }
}
