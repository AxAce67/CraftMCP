package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class ApprovalSummaryTest {

    @Test
    void showsTheCommandOrTheArgumentsWithoutTheWholeFile() {
        JsonObject command = new JsonObject();
        command.addProperty("command", "op Steve");
        assertEquals("op Steve", ApprovalQueue.summary(command));

        JsonObject write = new JsonObject();
        write.addProperty("path", "permissions.yml");
        write.addProperty("content", "x".repeat(5000));
        String s = ApprovalQueue.summary(write);
        assertEquals("permissions.yml", s);
        assertEquals(" (+1 -0 lines)", ApprovalQueue.changes("@@ -0,0 +1,1 @@\n+a: 1"));

        JsonObject restore = new JsonObject();
        restore.addProperty("path", "server.properties");
        restore.addProperty("id", "20261208-120000-000");
        assertEquals("server.properties <- backup 20261208-120000-000", ApprovalQueue.summary(restore));

        JsonObject other = new JsonObject();
        other.addProperty("world", "world");
        other.addProperty("content", "x".repeat(5000));
        assertTrue(other.toString().length() > 300 && ApprovalQueue.summary(other).contains("<5000 characters>"));
    }
}
