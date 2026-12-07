package sh.aki.craftmcp.common;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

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
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.HexFormat;

/** A small client for the Modrinth API, for finding and downloading plugins. */
public final class Modrinth {

    public static final String API = "https://api.modrinth.com/v2";
    private static final Duration TIMEOUT = Duration.ofSeconds(20);

    private final String api;
    private final String userAgent;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(TIMEOUT)
            .followRedirects(HttpClient.Redirect.NORMAL).build();

    public Modrinth(String api, String pluginVersion) {
        this.api = api.replaceAll("/+$", "");
        this.userAgent = "CraftMCP/" + pluginVersion + " (https://github.com/AxAce67/CraftMCP)";
    }

    public JsonElement get(String path) throws IOException, InterruptedException {
        return send(HttpRequest.newBuilder(URI.create(api + path)).GET());
    }

    public JsonObject post(String path, JsonObject body) throws IOException, InterruptedException {
        return send(HttpRequest.newBuilder(URI.create(api + path)).header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body.toString()))).getAsJsonObject();
    }

    /** null when Modrinth answers 404. */
    public JsonElement getOrNull(String path) throws IOException, InterruptedException {
        HttpResponse<String> r = raw(HttpRequest.newBuilder(URI.create(api + path)).GET());
        if (r.statusCode() == 404) {
            return null;
        }
        return parse(r);
    }

    private JsonElement send(HttpRequest.Builder request) throws IOException, InterruptedException {
        return parse(raw(request));
    }

    private HttpResponse<String> raw(HttpRequest.Builder request) throws IOException, InterruptedException {
        return http.send(request.timeout(TIMEOUT).header("User-Agent", userAgent).build(),
                HttpResponse.BodyHandlers.ofString());
    }

    private static JsonElement parse(HttpResponse<String> r) throws IOException {
        if (r.statusCode() != 200) {
            throw new IOException("Modrinth answered HTTP " + r.statusCode());
        }
        return JsonParser.parseString(r.body());
    }

    /** Downloads a file to {@code to}. */
    public void download(String url, Path to) throws IOException, InterruptedException {
        HttpResponse<Path> r = http.send(HttpRequest.newBuilder(URI.create(url)).timeout(Duration.ofMinutes(2))
                .header("User-Agent", userAgent).GET().build(), HttpResponse.BodyHandlers.ofFile(to));
        if (r.statusCode() != 200) {
            Files.deleteIfExists(to);
            throw new IOException("The download answered HTTP " + r.statusCode());
        }
    }

    /** The installed version of each jar Modrinth knows, by SHA-1. */
    public JsonObject versionsOf(Iterable<String> sha1s) throws IOException, InterruptedException {
        JsonObject body = new JsonObject();
        JsonArray hashes = new JsonArray();
        sha1s.forEach(hashes::add);
        body.add("hashes", hashes);
        body.addProperty("algorithm", "sha1");
        return post("/version_files", body);
    }

    public static String json(List<String> values) {
        JsonArray a = new JsonArray();
        values.forEach(a::add);
        return URLEncoder.encode(a.toString(), StandardCharsets.UTF_8);
    }

    /** The jars directly in a folder, by SHA-1, sorted by name. */
    public static Map<String, Path> jars(Path folder) throws IOException {
        List<Path> files = new ArrayList<>();
        try (DirectoryStream<Path> dir = Files.newDirectoryStream(folder, "*.jar")) {
            dir.forEach(files::add);
        }
        files.sort(null);
        Map<String, Path> jars = new LinkedHashMap<>();
        for (Path f : files) {
            if (Files.isRegularFile(f)) {
                jars.put(hash(f, "SHA-1"), f);
            }
        }
        return jars;
    }

    public static String hash(Path file, String algorithm) throws IOException {
        MessageDigest md;
        try {
            md = MessageDigest.getInstance(algorithm);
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
}
