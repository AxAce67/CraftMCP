package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.PathPolicy;
import sh.aki.craftmcp.common.Tool;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class FilePreviewTest {

    @TempDir
    Path root;

    private Tool tool(String name) {
        PathPolicy policy = new PathPolicy(root, List.of("plugins/", "server.properties"), List.of());
        return FileTools.all(policy, new Backups(root.resolve("backups"), root, 10), 512, y -> null).stream()
                .filter(t -> t.name().equals(name)).findFirst().orElseThrow();
    }

    @Test
    void theDiffOfAWriteKeepsSecretsHidden() throws Exception {
        Files.writeString(root.resolve("server.properties"), "motd=Hello\nrcon.password=hunter2\nmax-players=20\n");
        JsonObject args = new JsonObject();
        args.addProperty("path", "server.properties");
        args.addProperty("content", "motd=Hello\nrcon.password=<hidden:1>\nmax-players=50\n");
        Tool write = tool("write_file");
        String preview = write.preview(args);
        assertFalse(preview.contains("hunter2"), preview);
        assertTrue(preview.contains("-max-players=20") && preview.contains("+max-players=50"), preview);
        assertTrue(preview.contains(" rcon.password=<hidden:1>"), preview);
        assertEquals(Level.DANGEROUS, write.level(args));
    }

    @Test
    void noPreviewForAFileThatMayNotBeWritten() {
        JsonObject args = new JsonObject();
        args.addProperty("path", "../outside.yml");
        args.addProperty("content", "x: 1");
        assertEquals(null, tool("write_file").preview(args));
    }
}
