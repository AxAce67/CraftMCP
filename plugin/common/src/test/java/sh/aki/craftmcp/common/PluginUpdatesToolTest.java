package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import sh.aki.craftmcp.common.tools.PluginUpdatesTool;

import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PluginUpdatesToolTest {

    @TempDir
    Path dir;

    private HttpServer server;
    private final List<String> requests = new ArrayList<>();

    @AfterEach
    void stop() {
        if (server != null) {
            server.stop(0);
        }
    }

    private String api(String oldHash) throws IOException {
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/v2/", ex -> {
            String body = new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            String path = ex.getRequestURI().getPath();
            requests.add(path + " " + body);
            String out;
            if (path.equals("/v2/version_files")) {
                out = "{\"" + oldHash + "\":{\"id\":\"v1\",\"project_id\":\"p1\",\"version_number\":\"1.0\","
                        + "\"date_published\":\"2026-01-01T00:00:00Z\"}}";
            } else if (path.equals("/v2/version_files/update")) {
                out = "{\"" + oldHash + "\":{\"id\":\"v2\",\"project_id\":\"p1\",\"version_number\":\"1.1\","
                        + "\"date_published\":\"2026-06-01T00:00:00Z\"}}";
            } else {
                out = "[{\"id\":\"p1\",\"slug\":\"tickcap\",\"title\":\"TickCap\"}]";
            }
            byte[] b = out.getBytes(StandardCharsets.UTF_8);
            ex.sendResponseHeaders(200, b.length);
            ex.getResponseBody().write(b);
            ex.close();
        });
        server.start();
        return "http://127.0.0.1:" + server.getAddress().getPort() + "/v2";
    }

    @Test
    void reportsUpdatesAndUnknownJars() throws Exception {
        Files.writeString(dir.resolve("TickCap.jar"), "old");
        Files.writeString(dir.resolve("Custom.jar"), "custom");
        Files.writeString(dir.resolve("notes.txt"), "not a jar");
        String hash = sha1("old");
        PluginUpdatesTool tool = new PluginUpdatesTool(dir, List.of("paper", "spigot"), "1.21.4", nothing(), new Modrinth(api(hash), "test"));
        ToolResult r = tool.call(new JsonObject(), null).get();
        String text = r.text();
        assertFalse(r.error(), text);
        assertTrue(text.contains("TickCap (TickCap.jar, project tickcap): 1.0 -> 1.1"), text);
        assertTrue(text.contains("https://modrinth.com/plugin/tickcap"), text);
        assertTrue(text.contains("Custom.jar"), text);
        assertFalse(text.contains("notes.txt"), text);
        assertTrue(text.contains("Could not reach CraftShelf"), text);
        assertEquals(3, requests.size());
        assertTrue(requests.get(1).contains("\"game_versions\":[\"1.21.4\"]"), requests.get(1));
        assertTrue(requests.get(1).contains("\"loaders\":[\"paper\",\"spigot\"]"), requests.get(1));
    }

    @Test
    void saysWhenThereAreNoJars() throws Exception {
        PluginUpdatesTool tool = new PluginUpdatesTool(dir, List.of("velocity"), null, new CraftShelf("http://127.0.0.1:1", "test"),
                new Modrinth("http://127.0.0.1:1/v2", "test"));
        ToolResult r = tool.call(new JsonObject(), null).get();
        assertFalse(r.error());
        assertTrue(r.text().contains("no plugin jars"), r.text());
    }

    /** A CraftShelf that cannot be reached. */
    private static CraftShelf nothing() {
        return new CraftShelf("http://127.0.0.1:1", "test");
    }

    private static String sha1(String s) throws Exception {
        return java.util.HexFormat.of().formatHex(java.security.MessageDigest.getInstance("SHA-1")
                .digest(s.getBytes(StandardCharsets.UTF_8)));
    }
}
