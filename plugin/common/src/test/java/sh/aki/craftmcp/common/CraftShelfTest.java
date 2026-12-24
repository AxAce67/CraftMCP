package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import sh.aki.craftmcp.common.tools.InstallPluginTool;
import sh.aki.craftmcp.common.tools.PluginUpdatesTool;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Updates and installs from a fake CraftShelf with the project "feather": 0.3.0 for a newer Minecraft, 0.2.0, 0.1.0.
 * The fake Modrinth beside it has a project "feather" too, whose files must not be used.
 */
class CraftShelfTest {

    @TempDir
    Path root;

    private HttpServer server;
    private String host;
    private Path plugins;
    private final List<String> modrinth = new ArrayList<>();
    private byte[] served;
    private final byte[] v1 = jar("Feather", "one");
    private final byte[] v2 = jar("Feather", "two");

    private static byte[] jar(String name, String content) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (ZipOutputStream z = new ZipOutputStream(out)) {
            z.putNextEntry(new ZipEntry("plugin.yml"));
            z.write(("main: x\nname: '" + name + "'\ndescription: " + content).getBytes(StandardCharsets.UTF_8));
        } catch (IOException e) {
            throw new IllegalStateException(e);
        }
        return out.toByteArray();
    }

    private static String sha256(byte[] b) throws Exception {
        return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(b));
    }

    private String version(String number, byte[] jar, String channel, String minecraft) throws Exception {
        return ("{'number':'%s','channel':'%s','date':'2026-12-0%s','url':'https://shelf.aki.sh/p/feather/v/%s','files':["
                + "{'name':'Feather-%s.jar','sha256':'%s','loaders':['paper'],'game_versions':['%s'],'url':'%s/files/%s'}]}")
                .formatted(number, channel, number.charAt(2) + "T00:00:00Z", number, number, sha256(jar), minecraft, host, number);
    }

    @BeforeEach
    void start() throws Exception {
        served = v2;
        server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        host = "http://127.0.0.1:" + server.getAddress().getPort();
        String versions = "{'versions':[" + version("0.3.0", jar("Feather", "three"), "release", "26.4") + ","
                + version("0.2.0", v2, "beta", "1.21.4") + "," + version("0.1.0", v1, "beta", "1.21.4") + "]}";
        server.createContext("/", ex -> {
            String path = ex.getRequestURI().getPath();
            byte[] out = switch (path) {
                case "/shelf/projects" -> "{'projects':[{'slug':'feather','name':'Feather','loaders':['paper']},{'slug':'proxy-only','name':'P','loaders':['velocity']}]}".getBytes(StandardCharsets.UTF_8);
                case "/shelf/projects/feather" -> "{'slug':'feather','name':'Feather'}".getBytes(StandardCharsets.UTF_8);
                case "/shelf/projects/feather/versions" -> versions.getBytes(StandardCharsets.UTF_8);
                case "/files/0.2.0" -> served;
                case "/v2/version_files", "/v2/version_files/update" -> "{}".getBytes(StandardCharsets.UTF_8);
                default -> null;
            };
            if (path.startsWith("/v2/")) {
                modrinth.add(path + " " + new String(ex.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            }
            ex.sendResponseHeaders(out == null ? 404 : 200, out == null ? -1 : out.length);
            if (out != null) {
                ex.getResponseBody().write(out);
            }
            ex.close();
        });
        server.start();
        plugins = Files.createDirectories(root.resolve("plugins"));
    }

    @AfterEach
    void stop() {
        server.stop(0);
    }

    private ToolResult updates() throws Exception {
        return new PluginUpdatesTool(plugins, List.of("paper", "bukkit"), "1.21.4", new CraftShelf(host + "/shelf", "test"),
                new Modrinth(host + "/v2", "test")).call(new JsonObject(), null).get();
    }

    private InstallPluginTool installer() {
        return new InstallPluginTool(plugins, plugins.resolve("CraftMCP/old-jars"), List.of("paper", "bukkit"), "1.21.4",
                new CraftShelf(host + "/shelf", "test"), new Modrinth(host + "/v2", "test"), List.of(host + "/files/"));
    }

    private ToolResult install(String project, String version) throws Exception {
        JsonObject a = new JsonObject();
        a.addProperty("project", project);
        a.addProperty("version", version);
        return installer().call(a, null).get();
    }

    @Test
    void findsUpdatesForThisMinecraftVersion() throws Exception {
        Files.write(plugins.resolve("renamed.jar"), v1);
        Files.writeString(plugins.resolve("Other.jar"), "other");
        String text = updates().text();
        assertTrue(text.contains("Feather (renamed.jar, project https://shelf.aki.sh/p/feather): 0.1.0 -> 0.2.0, released 2026-12-02"), text);
        assertTrue(text.contains("Not on CraftShelf or Modrinth (check them by hand):\n  Other.jar"), text);
        // Modrinth is asked about the other jar alone
        assertEquals(41, modrinth.get(0).split("\"hashes\":\\[\"")[1].indexOf(']'), modrinth.get(0));
    }

    @Test
    void doesNotAskModrinthWhenEverythingIsOnTheShelf() throws Exception {
        Files.write(plugins.resolve("Feather-0.2.0.jar"), v2);
        String text = updates().text();
        assertTrue(text.contains("Up to date:\n  Feather 0.2.0 (Feather-0.2.0.jar)"), text);
        assertTrue(modrinth.isEmpty(), modrinth.toString());
    }

    @Test
    void updatesAndMovesTheOldJars() throws Exception {
        Files.write(plugins.resolve("Feather-0.1.0.jar"), v1);
        Files.write(plugins.resolve("feather-mine.jar"), jar("Feather", "built by hand"));
        Files.write(plugins.resolve("Other.jar"), jar("Other", "x"));
        ToolResult r = install("feather", "");
        assertFalse(r.error(), r.text());
        assertTrue(r.text().startsWith("Updated Feather 0.2.0 (Feather-0.2.0.jar) from CraftShelf."), r.text());
        assertArrayEquals(v2, Files.readAllBytes(plugins.resolve("Feather-0.2.0.jar")));
        assertFalse(Files.exists(plugins.resolve("Feather-0.1.0.jar")));
        assertFalse(Files.exists(plugins.resolve("feather-mine.jar")));
        assertTrue(Files.exists(plugins.resolve("Other.jar")));
        assertTrue(install("https://shelf.aki.sh/en/p/feather", "0.2.0").text().contains("already installed"));
    }

    @Test
    void refusesAJarThatDoesNotMatchItsHash() throws Exception {
        served = jar("Feather", "tampered");
        Files.write(plugins.resolve("Feather-0.1.0.jar"), v1);
        ToolResult r = install("feather", "");
        assertTrue(r.error() && r.text().contains("does not match"), r.text());
        assertTrue(Files.exists(plugins.resolve("Feather-0.1.0.jar")));
        assertFalse(Files.exists(plugins.resolve("Feather-0.2.0.jar.part")));
    }

    @Test
    void saysWhichVersionsFit() throws Exception {
        ToolResult r = install("feather", "0.3.0");
        assertTrue(r.error() && r.text().contains("Versions that fit: 0.2.0, 0.1.0."), r.text());
    }

    @Test
    void theUrlChoosesTheSite() throws Exception {
        assertTrue(install("https://modrinth.com/plugin/feather", "").error());
        assertTrue(modrinth.get(0).startsWith("/v2/project/feather"), modrinth.toString());
        modrinth.clear();
        ToolResult r = install("https://shelf.aki.sh/p/nothing", "");
        assertTrue(r.error() && r.text().contains("no CraftShelf project"), r.text());
        assertTrue(modrinth.isEmpty(), modrinth.toString());
        assertThrows(IllegalArgumentException.class, () -> install("https://example.com/shelf.aki.sh/p/feather", ""));
    }

    @Test
    void aMistakeInTheConfigIsFound() throws Exception {
        Path config = root.resolve("config.yml");
        assertEquals(null, YamlSource.mistake(config));
        Files.writeString(config, "mode: ask\n");
        assertEquals(null, YamlSource.mistake(config));
        Files.writeString(config, "mode: \"ask\nmax-mode: ask\n");
        assertTrue(YamlSource.mistake(config) != null);
        Files.writeString(config, "# mode: ask\n");
        assertEquals(null, YamlSource.mistake(config));
        Files.writeString(config, "just words");
        assertTrue(YamlSource.mistake(config) != null);
    }
}
