package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;

/**
 * Looks up the installed plugin jars on Modrinth by their SHA-1 and tells which have a newer version. Only the
 * hashes are sent, and only when the tool is called.
 */
public final class PluginUpdatesTool extends SimpleTool {

    public static final String MODRINTH = "https://api.modrinth.com/v2";

    private static final Duration TIMEOUT = Duration.ofSeconds(15);

    private final Path pluginsDir;
    private final List<String> loaders;
    private final String gameVersion;
    private final String api;
    private final String userAgent;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(TIMEOUT).build();

    /**
     * @param loaders     Modrinth loaders the jars run on, e.g. paper, spigot, bukkit
     * @param gameVersion the Minecraft version to find updates for, or null for any (a proxy)
     * @param api         the Modrinth API, e.g. https://api.modrinth.com/v2
     */
    public PluginUpdatesTool(Path pluginsDir, List<String> loaders, String gameVersion, String api, String pluginVersion) {
        super("plugin_updates", Level.READ, "Checks Modrinth for newer versions of the installed plugins (for this"
                + (gameVersion == null ? "" : " Minecraft version and") + " server software). Lists each plugin jar"
                + " with its installed and latest version and a link, and the jars Modrinth does not know (from"
                + " elsewhere, or built locally). Only the SHA-1 hashes of the jars are sent to Modrinth.",
                Schema.object().build());
        this.pluginsDir = pluginsDir;
        this.loaders = List.copyOf(loaders);
        this.gameVersion = gameVersion;
        this.api = api.replaceAll("/+$", "");
        this.userAgent = "CraftMCP/" + pluginVersion + " (https://github.com/AxAce67/CraftMCP)";
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        return offMain(() -> {
            Map<String, String> jars; // sha1 -> file name
            try {
                jars = hashJars();
            } catch (IOException e) {
                return ToolResult.error("Could not read the plugins folder: " + e.getMessage());
            }
            if (jars.isEmpty()) {
                return ToolResult.ok("There are no plugin jars in " + pluginsDir.getFileName() + "/.");
            }
            try {
                return ToolResult.ok(check(jars));
            } catch (IOException e) {
                return ToolResult.error("Could not reach Modrinth: " + e.getMessage());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return ToolResult.error("Interrupted.");
            }
        });
    }

    private Map<String, String> hashJars() throws IOException {
        Map<String, String> jars = new LinkedHashMap<>();
        List<Path> files = new ArrayList<>();
        try (DirectoryStream<Path> dir = Files.newDirectoryStream(pluginsDir, "*.jar")) {
            dir.forEach(files::add);
        }
        files.sort(null);
        for (Path f : files) {
            if (Files.isRegularFile(f)) {
                jars.put(sha1(f), f.getFileName().toString());
            }
        }
        return jars;
    }

    private static String sha1(Path file) throws IOException {
        MessageDigest md;
        try {
            md = MessageDigest.getInstance("SHA-1");
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
        try (InputStream in = Files.newInputStream(file)) {
            byte[] buf = new byte[65536];
            for (int n; (n = in.read(buf)) > 0; ) {
                md.update(buf, 0, n);
            }
        }
        return HexFormat.of().formatHex(md.digest());
    }

    private String check(Map<String, String> jars) throws IOException, InterruptedException {
        JsonArray hashes = new JsonArray();
        jars.keySet().forEach(hashes::add);

        JsonObject body = new JsonObject();
        body.add("hashes", hashes);
        body.addProperty("algorithm", "sha1");
        JsonObject current = post("/version_files", body);

        JsonArray l = new JsonArray();
        loaders.forEach(l::add);
        body.add("loaders", l);
        if (gameVersion != null) {
            JsonArray g = new JsonArray();
            g.add(gameVersion);
            body.add("game_versions", g);
        }
        JsonObject latest = post("/version_files/update", body);

        Set<String> unique = new LinkedHashSet<>();
        current.entrySet().forEach(e -> unique.add(e.getValue().getAsJsonObject().get("project_id").getAsString()));
        JsonArray ids = new JsonArray();
        unique.forEach(ids::add);
        Map<String, JsonObject> projects = new LinkedHashMap<>();
        if (!ids.isEmpty()) {
            JsonElement list = get("/projects?ids=" + URLEncoder.encode(ids.toString(), StandardCharsets.UTF_8));
            for (JsonElement p : list.getAsJsonArray()) {
                projects.put(p.getAsJsonObject().get("id").getAsString(), p.getAsJsonObject());
            }
        }

        List<String> outdated = new ArrayList<>();
        List<String> upToDate = new ArrayList<>();
        List<String> unknown = new ArrayList<>();
        for (Map.Entry<String, String> jar : jars.entrySet()) {
            JsonObject installed = current.has(jar.getKey()) ? current.getAsJsonObject(jar.getKey()) : null;
            if (installed == null) {
                unknown.add(jar.getValue());
                continue;
            }
            JsonObject project = projects.get(installed.get("project_id").getAsString());
            String name = project != null ? project.get("title").getAsString() : installed.get("project_id").getAsString();
            String link = project != null ? "https://modrinth.com/plugin/" + project.get("slug").getAsString() : "";
            String have = installed.get("version_number").getAsString();
            JsonObject newest = latest.has(jar.getKey()) ? latest.getAsJsonObject(jar.getKey()) : null;
            if (newest != null && !newest.get("id").getAsString().equals(installed.get("id").getAsString())
                    && newest.get("date_published").getAsString().compareTo(installed.get("date_published").getAsString()) > 0) {
                outdated.add(String.format(Locale.ROOT, "%s (%s): %s -> %s, released %s, %s/version/%s", name,
                        jar.getValue(), have, newest.get("version_number").getAsString(),
                        newest.get("date_published").getAsString().substring(0, 10), link,
                        newest.get("version_number").getAsString()));
            } else {
                upToDate.add(name + " " + have + " (" + jar.getValue() + ")");
            }
        }

        StringBuilder s = new StringBuilder();
        s.append(outdated.isEmpty() ? "No updates found" : "Updates available (" + outdated.size() + ")");
        if (gameVersion != null) {
            s.append(" for Minecraft ").append(gameVersion);
        }
        s.append(":\n");
        outdated.forEach(x -> s.append("  ").append(x).append('\n'));
        if (!upToDate.isEmpty()) {
            s.append("Up to date:\n");
            upToDate.forEach(x -> s.append("  ").append(x).append('\n'));
        }
        if (!unknown.isEmpty()) {
            s.append("Not on Modrinth (check them by hand):\n");
            unknown.forEach(x -> s.append("  ").append(x).append('\n'));
        }
        return s.toString().strip();
    }

    private JsonObject post(String path, JsonObject body) throws IOException, InterruptedException {
        return send(HttpRequest.newBuilder(URI.create(api + path))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body.toString()))).getAsJsonObject();
    }

    private JsonElement get(String path) throws IOException, InterruptedException {
        return send(HttpRequest.newBuilder(URI.create(api + path)).GET());
    }

    private JsonElement send(HttpRequest.Builder request) throws IOException, InterruptedException {
        HttpResponse<String> r = http.send(request.timeout(TIMEOUT).header("User-Agent", userAgent).build(),
                HttpResponse.BodyHandlers.ofString());
        if (r.statusCode() != 200) {
            throw new IOException("HTTP " + r.statusCode());
        }
        return JsonParser.parseString(r.body());
    }
}
