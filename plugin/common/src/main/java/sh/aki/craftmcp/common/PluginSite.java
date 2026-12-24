package sh.aki.craftmcp.common;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;

/** A small client for a site that offers plugins: asks its JSON API and downloads files. */
class PluginSite {

    private static final Duration TIMEOUT = Duration.ofSeconds(20);

    private final String name;
    private final String api;
    private final String userAgent;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(TIMEOUT)
            .followRedirects(HttpClient.Redirect.NORMAL).build();

    PluginSite(String name, String api, String pluginVersion) {
        this.name = name;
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

    /** null when the site answers 404. */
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

    private JsonElement parse(HttpResponse<String> r) throws IOException {
        if (r.statusCode() != 200) {
            throw new IOException(name + " answered HTTP " + r.statusCode());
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
}
