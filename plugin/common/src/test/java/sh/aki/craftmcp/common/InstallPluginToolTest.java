package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import sh.aki.craftmcp.common.tools.InstallPluginTool;

import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.List;
import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class InstallPluginToolTest {

    @TempDir
    Path root;

    private HttpServer server;

    @AfterEach
    void stop() {
        server.stop(0);
    }

    private static String hex(String algorithm, String s) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance(algorithm).digest(s.getBytes(StandardCharsets.UTF_8)));
    }

    /** A fake Modrinth with project p1 (slug tickcap): 1.0 is installed as "old", 1.1 is "new". */
    private InstallPluginTool tool(String servedJar) throws Exception {
        String oldSha1 = hex("SHA-1", "old");
        String newSha512 = hex("SHA-512", "new");
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        String base = "http://127.0.0.1:%d";
        server.createContext("/", ex -> {
            String path = ex.getRequestURI().getPath();
            String out;
            int code = 200;
            String host = String.format(base, server.getAddress().getPort());
            switch (path) {
                case "/v2/project/tickcap" -> out = "{\"id\":\"p1\",\"slug\":\"tickcap\",\"title\":\"TickCap\"}";
                case "/v2/project/p1/version" -> out = "[{\"id\":\"v2\",\"version_number\":\"1.1\",\"version_type\":\"release\","
                        + "\"files\":[{\"filename\":\"TickCap-1.1.jar\",\"primary\":true,\"url\":\"" + host + "/cdn/TickCap-1.1.jar\","
                        + "\"hashes\":{\"sha512\":\"" + newSha512 + "\"}}],"
                        + "\"dependencies\":[{\"project_id\":\"p2\",\"dependency_type\":\"required\"}]}]";
                case "/v2/version_files" -> out = "{\"" + oldSha1 + "\":{\"id\":\"v1\",\"project_id\":\"p1\",\"version_number\":\"1.0\"}}";
                case "/v2/projects" -> out = "[{\"id\":\"p2\",\"slug\":\"commonlib\",\"title\":\"CommonLib\"}]";
                case "/cdn/TickCap-1.1.jar" -> out = servedJar;
                default -> {
                    out = "{}";
                    code = 404;
                }
            }
            byte[] b = out.getBytes(StandardCharsets.UTF_8);
            ex.sendResponseHeaders(code, b.length);
            ex.getResponseBody().write(b);
            ex.close();
        });
        server.start();
        String host = String.format(base, server.getAddress().getPort());
        Path plugins = root.resolve("plugins");
        Files.createDirectories(plugins);
        Files.writeString(plugins.resolve("TickCap-1.0.jar"), "old");
        Files.writeString(plugins.resolve("Other.jar"), "other");
        return new InstallPluginTool(plugins, plugins.resolve("CraftMCP/old-jars"), List.of("paper"), "1.21.4",
                new CraftShelf(host + "/shelf", "test"), new Modrinth(host + "/v2", "test"), List.of(host + "/cdn/"));
    }

    private static JsonObject args(String project) {
        JsonObject a = new JsonObject();
        a.addProperty("project", project);
        return a;
    }

    @Test
    void updatesAndMovesTheOldJar() throws Exception {
        InstallPluginTool tool = tool("new");
        ToolResult r = tool.call(args("https://modrinth.com/plugin/tickcap"), null).get();
        assertFalse(r.error(), r.text());
        assertTrue(r.text().startsWith("Updated TickCap 1.1 (TickCap-1.1.jar)"), r.text());
        assertTrue(r.text().contains("It needs: CommonLib (commonlib)"), r.text());
        Path plugins = root.resolve("plugins");
        assertEquals("new", Files.readString(plugins.resolve("TickCap-1.1.jar")));
        assertFalse(Files.exists(plugins.resolve("TickCap-1.0.jar")));
        assertTrue(Files.exists(plugins.resolve("Other.jar")));
        try (Stream<Path> moved = Files.walk(plugins.resolve("CraftMCP/old-jars"))) {
            assertTrue(moved.anyMatch(p -> p.getFileName().toString().equals("TickCap-1.0.jar")));
        }
    }

    @Test
    void refusesAJarThatDoesNotMatchItsHash() throws Exception {
        InstallPluginTool tool = tool("tampered");
        ToolResult r = tool.call(args("tickcap"), null).get();
        assertTrue(r.error(), r.text());
        assertTrue(r.text().contains("does not match"), r.text());
        Path plugins = root.resolve("plugins");
        assertTrue(Files.exists(plugins.resolve("TickCap-1.0.jar")));
        assertFalse(Files.exists(plugins.resolve("TickCap-1.1.jar")));
        assertFalse(Files.exists(plugins.resolve("TickCap-1.1.jar.part")));
    }

    @Test
    void isAlwaysDangerousAndChecksTheProject() throws Exception {
        InstallPluginTool tool = tool("new");
        assertEquals(Level.DANGEROUS, tool.level(args("tickcap")));
        assertThrows(IllegalArgumentException.class, () -> tool.level(args("../../etc")));
    }

    @Test
    void explainsAnUnknownProject() throws Exception {
        ToolResult r = tool("new").call(args("nothing-here"), null).get();
        assertTrue(r.error() && r.text().contains("no CraftShelf or Modrinth project"), r.text());
    }

}
