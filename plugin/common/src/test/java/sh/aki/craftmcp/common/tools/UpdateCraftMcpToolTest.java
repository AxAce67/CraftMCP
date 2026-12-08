package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.ToolResult;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class UpdateCraftMcpToolTest {

    @TempDir
    Path root;

    private HttpServer server;
    private String base;
    private final Map<String, byte[]> files = new HashMap<>();

    @BeforeEach
    void start() throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", ex -> {
            byte[] body = files.get(ex.getRequestURI().getPath());
            ex.sendResponseHeaders(body == null ? 404 : 200, body == null ? -1 : body.length);
            if (body != null) {
                ex.getResponseBody().write(body);
            }
            ex.close();
        });
        server.start();
        base = "http://127.0.0.1:" + server.getAddress().getPort();
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    private static String sha256(byte[] b) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(b));
    }

    /** A release 0.5.0 with these jars, and SHA256SUMS listing `listed` for each (null: the right sum). */
    private void release(Map<String, byte[]> jars, String wrongSum) throws Exception {
        StringBuilder assets = new StringBuilder();
        StringBuilder sums = new StringBuilder();
        for (var e : jars.entrySet()) {
            files.put("/dl/v0.5.0/" + e.getKey(), e.getValue());
            assets.append("{\"name\":\"").append(e.getKey()).append("\",\"browser_download_url\":\"").append(base)
                    .append("/dl/v0.5.0/").append(e.getKey()).append("\"},");
            sums.append(wrongSum != null ? wrongSum : sha256(e.getValue())).append("  ").append(e.getKey()).append('\n');
        }
        files.put("/dl/v0.5.0/SHA256SUMS", sums.toString().getBytes(StandardCharsets.UTF_8));
        assets.append("{\"name\":\"SHA256SUMS\",\"browser_download_url\":\"").append(base).append("/dl/v0.5.0/SHA256SUMS\"}");
        files.put("/api/releases/latest", ("{\"tag_name\":\"v0.5.0\",\"assets\":[" + assets + "]}").getBytes(StandardCharsets.UTF_8));
    }

    private UpdateCraftMcpTool tool(Path dir, String kind, String current, String game) {
        return new UpdateCraftMcpTool(dir, root.resolve("plugins/CraftMCP/old-jars"), kind, current, game, base + "/api", base + "/dl/");
    }

    private static ToolResult run(UpdateCraftMcpTool t, JsonObject args) {
        return t.call(args, new CallContext("id", "test")).join();
    }

    @Test
    void replacesThePaperJar() throws Exception {
        Path plugins = Files.createDirectories(root.resolve("plugins"));
        Files.writeString(plugins.resolve("CraftMCP-Paper-0.4.0.jar"), "old");
        Files.writeString(plugins.resolve("Other-1.0.jar"), "other");
        byte[] jar = "new paper".getBytes(StandardCharsets.UTF_8);
        release(Map.of("CraftMCP-Paper-0.5.0.jar", jar, "CraftMCP-Velocity-0.5.0.jar", "v".getBytes()), null);

        ToolResult r = run(tool(plugins, "Paper", "0.4.0", null), new JsonObject());
        assertFalse(r.error(), r.text());
        assertEquals("new paper", Files.readString(plugins.resolve("CraftMCP-Paper-0.5.0.jar")));
        assertFalse(Files.exists(plugins.resolve("CraftMCP-Paper-0.4.0.jar")));
        assertTrue(Files.exists(plugins.resolve("Other-1.0.jar")));
        try (var old = Files.walk(root.resolve("plugins/CraftMCP/old-jars"))) {
            assertTrue(old.anyMatch(p -> p.getFileName().toString().equals("CraftMCP-Paper-0.4.0.jar")));
        }
        assertTrue(r.text().contains("Restart"));
    }

    /** Paper passes the folders as relative paths ("plugins"); 0.4.1 lost the jar there. */
    @Test
    void worksWithRelativeFoldersLikePapers() throws Exception {
        Path plugins = Path.of("craftmcp-update-test-" + System.nanoTime());
        try {
            Files.createDirectories(plugins);
            Files.writeString(plugins.resolve("CraftMCP-Paper-0.4.0.jar"), "old");
            release(Map.of("CraftMCP-Paper-0.5.0.jar", "new".getBytes()), null);
            UpdateCraftMcpTool t = new UpdateCraftMcpTool(plugins, plugins.resolve("CraftMCP/old-jars"), "Paper", "0.4.0", null,
                    base + "/api", base + "/dl/");
            ToolResult r = run(t, new JsonObject());
            assertFalse(r.error(), r.text());
            assertEquals("new", Files.readString(plugins.resolve("CraftMCP-Paper-0.5.0.jar")));
            assertTrue(r.text().contains("CraftMCP/old-jars/"), r.text());
        } finally {
            try (var all = Files.walk(plugins)) {
                all.sorted(java.util.Comparator.reverseOrder()).forEach(f -> f.toFile().delete());
            }
        }
    }

    @Test
    void aFailedSwapPutsTheOldJarBack() throws Exception {
        Path plugins = Files.createDirectories(root.resolve("plugins"));
        Path old = Files.writeString(plugins.resolve("CraftMCP-Paper-0.4.0.jar"), "old");
        Path part = Files.writeString(plugins.resolve("new.part"), "new");
        // A folder with something in it cannot be replaced by the new jar.
        Path target = Files.createDirectories(plugins.resolve("CraftMCP-Paper-0.5.0.jar"));
        Files.writeString(target.resolve("x"), "x");
        org.junit.jupiter.api.Assertions.assertThrows(IOException.class,
                () -> JarSwap.replace(part, target, java.util.List.of(old), root.resolve("keep"), root));
        assertEquals("old", Files.readString(old));
    }

    @Test
    void picksTheModJarForItsMinecraftVersion() throws Exception {
        Path mods = Files.createDirectories(root.resolve("mods"));
        Files.writeString(mods.resolve("CraftMCP-Fabric-0.4.0+1.21.11.jar"), "old");
        release(Map.of("CraftMCP-Fabric-0.5.0+1.21.11.jar", "a".getBytes(), "CraftMCP-Fabric-0.5.0+26.3.jar", "b".getBytes()), null);
        ToolResult r = run(tool(mods, "Fabric", "0.4.0", "1.21.10"), new JsonObject());
        assertFalse(r.error(), r.text());
        assertEquals("a", Files.readString(mods.resolve("CraftMCP-Fabric-0.5.0+1.21.11.jar")));
    }

    @Test
    void aWrongSumChangesNothing() throws Exception {
        Path plugins = Files.createDirectories(root.resolve("plugins"));
        Files.writeString(plugins.resolve("CraftMCP-Paper-0.4.0.jar"), "old");
        release(Map.of("CraftMCP-Paper-0.5.0.jar", "tampered".getBytes()), "0".repeat(64));
        ToolResult r = run(tool(plugins, "Paper", "0.4.0", null), new JsonObject());
        assertTrue(r.error());
        assertTrue(Files.exists(plugins.resolve("CraftMCP-Paper-0.4.0.jar")));
        assertFalse(Files.exists(plugins.resolve("CraftMCP-Paper-0.5.0.jar")));
        assertFalse(Files.exists(plugins.resolve("CraftMCP-Paper-0.5.0.jar.part")));
    }

    @Test
    void checkingAndBeingCurrentChangeNothing() throws Exception {
        Path plugins = Files.createDirectories(root.resolve("plugins"));
        release(Map.of("CraftMCP-Paper-0.5.0.jar", "x".getBytes()), null);
        JsonObject check = new JsonObject();
        check.addProperty("check", true);
        UpdateCraftMcpTool t = tool(plugins, "Paper", "0.4.0", null);
        assertEquals(Level.READ, t.level(check));
        assertEquals(Level.DANGEROUS, t.level(new JsonObject()));
        assertTrue(run(t, check).text().contains("0.5.0 is out"));
        assertTrue(run(tool(plugins, "Paper", "0.5.0", null), new JsonObject()).text().contains("already the newest"));
        try (var list = Files.list(plugins)) {
            assertEquals(0, list.count());
        }
    }

    @Test
    void versionsCompareByNumber() {
        assertTrue(UpdateCraftMcpTool.compare("0.10.0", "0.4.1") > 0);
        assertEquals(0, UpdateCraftMcpTool.compare("0.4.0", "0.4.0"));
        assertEquals("ab", UpdateCraftMcpTool.sumOf("ab  x.jar\n" + "c".repeat(64) + "  y.jar", "x.jar") == null ? "ab" : "no");
    }
}
