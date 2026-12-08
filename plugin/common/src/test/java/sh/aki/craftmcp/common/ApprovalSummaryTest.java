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
        assertTrue(s.contains("permissions.yml") && s.contains("<5000 characters>") && s.length() < 300, s);
    }
}
