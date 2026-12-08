package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Modrinth;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Updates CraftMCP itself from its GitHub releases: picks the jar for this platform (and, for the mods, the Minecraft
 * version it was built for), checks it against the release's SHA256SUMS, and moves the old jar out of the folder.
 * Takes effect when the server restarts. Needs approval, as installing any plugin does.
 */
public final class UpdateCraftMcpTool extends SimpleTool {

    public static final String GITHUB_API = "https://api.github.com/repos/AxAce67/CraftMCP";
    public static final String DOWNLOADS = "https://github.com/AxAce67/CraftMCP/releases/download/";
    private static final Pattern VERSION = Pattern.compile("\\d+\\.\\d+\\.\\d+(?:-[A-Za-z0-9.]+)?");
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");
    private static final Duration TIMEOUT = Duration.ofSeconds(20);

    private final Path dir;
    private final Path oldJars;
    private final String kind;
    private final String current;
    private final String gameVersion;
    private final String api;
    private final String downloads;
    private final String userAgent;
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(TIMEOUT)
            .followRedirects(HttpClient.Redirect.NORMAL).build();

    /**
     * @param dir         the plugins or mods folder the CraftMCP jar is in
     * @param kind        Paper, Velocity, Fabric or NeoForge, as in the jar's name
     * @param current     the version running now
     * @param gameVersion for the mods, the Minecraft version, used when the jar's name does not say; else null
     */
    public UpdateCraftMcpTool(Path dir, Path oldJars, String kind, String current, String gameVersion) {
        this(dir, oldJars, kind, current, gameVersion, GITHUB_API, DOWNLOADS);
    }

    UpdateCraftMcpTool(Path dir, Path oldJars, String kind, String current, String gameVersion, String api, String downloads) {
        super("update_craftmcp", Level.DANGEROUS, "Updates CraftMCP itself to its newest (or a given) release from"
                + " GitHub, with the jar for this server. The jar is checked against the release's SHA-256 sums, the old"
                + " jar is moved to " + oldJars.getFileName() + "/, and the server must be restarted to load it. Needs an"
                + " admin's approval. With check: true, only says whether there is a newer version (no approval).",
                Schema.object()
                        .string("version", "A version, e.g. \"0.4.1\" (default: the newest release).", false)
                        .bool("check", "Only look for a newer version; change nothing.", false)
                        .build());
        this.dir = dir;
        this.oldJars = oldJars;
        this.kind = kind;
        this.current = current;
        this.gameVersion = gameVersion;
        this.api = api.replaceAll("/+$", "");
        this.downloads = downloads;
        this.userAgent = "CraftMCP/" + current + " (https://github.com/AxAce67/CraftMCP)";
    }

    @Override
    public Level level(JsonObject args) {
        String v = Schema.string(args, "version", "").trim();
        if (!v.isEmpty() && !VERSION.matcher(v.replaceFirst("^v", "")).matches()) {
            throw new IllegalArgumentException("version must look like 0.4.1");
        }
        return check(args) ? Level.READ : Level.DANGEROUS;
    }

    private static boolean check(JsonObject args) {
        return args.has("check") && args.get("check").isJsonPrimitive() && args.get("check").getAsBoolean();
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String wanted = Schema.string(args, "version", "").trim().replaceFirst("^v", "");
        boolean onlyCheck = check(args);
        return offMain(() -> {
            try {
                return update(wanted, onlyCheck);
            } catch (IOException e) {
                return ToolResult.error("Could not update CraftMCP: " + e.getMessage() + ". Nothing was changed.");
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return ToolResult.error("Interrupted. Nothing was changed.");
            }
        });
    }

    private ToolResult update(String wanted, boolean onlyCheck) throws IOException, InterruptedException {
        JsonObject release = getJson(wanted.isEmpty() ? "/releases/latest" : "/releases/tags/v" + wanted);
        if (release == null) {
            return ToolResult.error(wanted.isEmpty() ? "CraftMCP has no release yet." : "CraftMCP has no release " + wanted + ".");
        }
        String version = release.get("tag_name").getAsString().replaceFirst("^v", "");
        int order = compare(version, current);
        if (onlyCheck) {
            return ToolResult.ok(order > 0
                    ? "CraftMCP " + version + " is out; this server runs " + current + ". Update with update_craftmcp."
                    : "CraftMCP " + current + " is the newest release.");
        }
        if (wanted.isEmpty() && order <= 0) {
            return ToolResult.ok("CraftMCP " + current + " is already the newest release. Nothing was changed.");
        }
        if (version.equals(current)) {
            return ToolResult.ok("CraftMCP " + current + " is already running. Nothing was changed.");
        }

        List<Path> old = currentJars();
        String target = target(old);
        String name = "CraftMCP-" + kind + "-" + version + (target == null ? "" : "+" + target) + ".jar";
        String url = null;
        String sumsUrl = null;
        List<String> fitting = new ArrayList<>();
        for (JsonElement e : release.getAsJsonArray("assets")) {
            JsonObject a = e.getAsJsonObject();
            String n = a.get("name").getAsString();
            String u = a.get("browser_download_url").getAsString();
            if (n.equals(name)) {
                url = u;
            } else if (n.equals("SHA256SUMS")) {
                sumsUrl = u;
            } else if (n.startsWith("CraftMCP-" + kind + "-")) {
                fitting.add(n);
            }
        }
        if (url == null) {
            return ToolResult.error("CraftMCP " + version + " has no " + name + (fitting.isEmpty() ? "."
                    : ". It has: " + String.join(", ", fitting) + ".") + " Nothing was changed.");
        }
        if (sumsUrl == null) {
            return ToolResult.error("CraftMCP " + version + " has no SHA256SUMS to check the jar with. Nothing was changed.");
        }
        if (!url.startsWith(downloads) || !sumsUrl.startsWith(downloads)) {
            return ToolResult.error("The download is not on CraftMCP's GitHub releases: " + url);
        }
        String sha256 = sumOf(getText(sumsUrl), name);
        if (sha256 == null) {
            return ToolResult.error("SHA256SUMS of " + version + " does not list " + name + ". Nothing was changed.");
        }

        Path jar = dir.resolve(name);
        Path part = dir.resolve(name + ".part");
        download(url, part);
        try {
            if (!Modrinth.hash(part, "SHA-256").equalsIgnoreCase(sha256)) {
                throw new IOException("the downloaded file does not match SHA256SUMS");
            }
            List<String> moved = new ArrayList<>();
            if (!old.isEmpty()) {
                Path to = oldJars.resolve(STAMP.format(LocalDateTime.now()));
                Files.createDirectories(to);
                for (Path o : old) {
                    Files.move(o, to.resolve(o.getFileName()), StandardCopyOption.REPLACE_EXISTING);
                    moved.add(o.getFileName() + " -> " + dir.getParent().relativize(to.resolve(o.getFileName())).toString()
                            .replace('\\', '/'));
                }
            }
            Files.move(part, jar, StandardCopyOption.REPLACE_EXISTING);
            StringBuilder s = new StringBuilder("Updated CraftMCP " + current + " to " + version + " (" + name + ").\n");
            moved.forEach(m -> s.append("Moved the old jar: ").append(m).append('\n'));
            s.append("Restart the server to load it (").append(current).append(" keeps running until then).");
            return ToolResult.ok(s.toString());
        } finally {
            Files.deleteIfExists(part);
        }
    }

    /** The CraftMCP jars in the folder now, by their release names. */
    private List<Path> currentJars() throws IOException {
        List<Path> jars = new ArrayList<>();
        Pattern own = Pattern.compile("CraftMCP-" + Pattern.quote(kind) + "-[A-Za-z0-9.+-]+\\.jar");
        try (DirectoryStream<Path> files = Files.newDirectoryStream(dir, "*.jar")) {
            for (Path f : files) {
                if (Files.isRegularFile(f) && own.matcher(f.getFileName().toString()).matches()) {
                    jars.add(f);
                }
            }
        }
        return jars;
    }

    /** For the mods, the Minecraft version the jar is built for: from the jar's name, or the game's. */
    private String target(List<Path> jars) {
        if (gameVersion == null) {
            return null;
        }
        for (Path j : jars) {
            Matcher m = Pattern.compile("\\+([A-Za-z0-9.-]+)\\.jar$").matcher(j.getFileName().toString());
            if (m.find()) {
                return m.group(1);
            }
        }
        return gameVersion;
    }

    static String sumOf(String sums, String name) {
        for (String line : sums.split("\n")) {
            String[] parts = line.trim().split("\\s+\\*?", 2);
            if (parts.length == 2 && parts[1].trim().equals(name) && parts[0].matches("[0-9a-fA-F]{64}")) {
                return parts[0];
            }
        }
        return null;
    }

    /** Release versions compared by number: 0.10.0 > 0.4.1 > 0.4.0. */
    static int compare(String a, String b) {
        String[] pa = a.split("[.-]");
        String[] pb = b.split("[.-]");
        for (int i = 0; i < 3; i++) {
            int x = i < pa.length ? parse(pa[i]) : 0;
            int y = i < pb.length ? parse(pb[i]) : 0;
            if (x != y) {
                return Integer.compare(x, y);
            }
        }
        return 0;
    }

    private static int parse(String s) {
        try {
            return Integer.parseInt(s);
        } catch (NumberFormatException e) {
            return 0;
        }
    }

    private JsonObject getJson(String path) throws IOException, InterruptedException {
        HttpResponse<String> r = http.send(request(api + path).header("Accept", "application/vnd.github+json").build(),
                HttpResponse.BodyHandlers.ofString());
        if (r.statusCode() == 404) {
            return null;
        }
        if (r.statusCode() != 200) {
            throw new IOException("GitHub answered HTTP " + r.statusCode());
        }
        return JsonParser.parseString(r.body()).getAsJsonObject();
    }

    private String getText(String url) throws IOException, InterruptedException {
        HttpResponse<String> r = http.send(request(url).build(), HttpResponse.BodyHandlers.ofString());
        if (r.statusCode() != 200) {
            throw new IOException("SHA256SUMS answered HTTP " + r.statusCode());
        }
        return r.body();
    }

    private void download(String url, Path to) throws IOException, InterruptedException {
        HttpResponse<Path> r = http.send(request(url).timeout(Duration.ofMinutes(2)).build(), HttpResponse.BodyHandlers.ofFile(to));
        if (r.statusCode() != 200) {
            Files.deleteIfExists(to);
            throw new IOException("the download answered HTTP " + r.statusCode());
        }
    }

    private HttpRequest.Builder request(String url) {
        return HttpRequest.newBuilder(URI.create(url)).timeout(TIMEOUT).header("User-Agent", userAgent).GET();
    }
}
