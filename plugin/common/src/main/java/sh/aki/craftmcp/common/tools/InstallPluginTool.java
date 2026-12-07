package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Modrinth;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Installs or updates a plugin from Modrinth: downloads the jar, checks its hash, and moves the old jar of the same
 * plugin out of the plugins folder. Takes effect when the server restarts. Always needs approval.
 */
public final class InstallPluginTool extends SimpleTool {

    private static final Pattern URL = Pattern.compile("modrinth\\.com/(?:plugin|mod|project)/([A-Za-z0-9_-]+)");
    private static final Pattern ID = Pattern.compile("[A-Za-z0-9_-]{2,64}");
    private static final Pattern FILE = Pattern.compile("[A-Za-z0-9._+-]{1,120}\\.jar");
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");

    private final Path pluginsDir;
    private final Path oldJars;
    private final List<String> loaders;
    private final String gameVersion;
    private final Modrinth modrinth;
    private final List<String> downloadHosts;
    private final String noun;

    public InstallPluginTool(Path pluginsDir, Path oldJars, List<String> loaders, String gameVersion, Modrinth modrinth,
                             List<String> downloadHosts) {
        this(pluginsDir, oldJars, loaders, gameVersion, modrinth, downloadHosts, "plugin");
    }

    /**
     * @param oldJars       where replaced jars are moved, outside the plugins folder's top level
     * @param downloadHosts URL prefixes downloads may come from
     * @param noun          "plugin" or "mod": what the jars are, in the tool's name and texts
     */
    public InstallPluginTool(Path pluginsDir, Path oldJars, List<String> loaders, String gameVersion, Modrinth modrinth,
                             List<String> downloadHosts, String noun) {
        super("install_" + noun, Level.DANGEROUS, "Installs a " + noun + " from Modrinth, or updates one to its newest (or a"
                + " given) version" + (gameVersion == null ? "" : " for this Minecraft version") + ". The jar's hash is"
                + " checked, the old jar of the same " + noun + " is moved to " + oldJars.getFileName() + "/ (it can be put"
                + " back by hand), and the server must be restarted to load it. Needs an admin's approval. Find the"
                + " project with " + noun + "_updates or on modrinth.com; required dependencies are listed in the result.",
                Schema.object()
                        .string("project", "The Modrinth project: its slug (e.g. \"luckperms\"), id or URL.", true)
                        .string("version", "A version number, e.g. \"5.4.145\" (default: the newest release).", false)
                        .build());
        this.pluginsDir = pluginsDir;
        this.oldJars = oldJars;
        this.loaders = List.copyOf(loaders);
        this.gameVersion = gameVersion;
        this.modrinth = modrinth;
        this.downloadHosts = List.copyOf(downloadHosts);
        this.noun = noun;
    }

    @Override
    public Level level(JsonObject args) {
        project(Schema.string(args, "project", ""));
        return Level.DANGEROUS;
    }

    static String project(String raw) {
        String s = raw.trim();
        Matcher m = URL.matcher(s);
        if (m.find()) {
            return m.group(1);
        }
        if (!ID.matcher(s).matches()) {
            throw new IllegalArgumentException("project must be a Modrinth slug, id or URL");
        }
        return s;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String project = project(Schema.string(args, "project", ""));
        String wanted = Schema.string(args, "version", "").trim();
        return offMain(() -> {
            try {
                return install(project, wanted);
            } catch (IOException e) {
                return ToolResult.error("Could not install: " + e.getMessage() + ". Nothing was changed.");
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return ToolResult.error("Interrupted. Nothing was changed.");
            }
        });
    }

    private ToolResult install(String slug, String wanted) throws IOException, InterruptedException {
        JsonElement p = modrinth.getOrNull("/project/" + slug);
        if (p == null) {
            return ToolResult.error("There is no Modrinth project " + slug + ".");
        }
        JsonObject projectJson = p.getAsJsonObject();
        String projectId = projectJson.get("id").getAsString();
        String title = projectJson.get("title").getAsString();

        String query = "?loaders=" + Modrinth.json(loaders)
                + (gameVersion == null ? "" : "&game_versions=" + Modrinth.json(List.of(gameVersion)));
        JsonArray versions = modrinth.get("/project/" + projectId + "/version" + query).getAsJsonArray();
        JsonObject version = pick(versions, wanted);
        if (version == null) {
            return ToolResult.error(wanted.isEmpty()
                    ? title + " has no version for " + String.join("/", loaders)
                    + (gameVersion == null ? "" : " on Minecraft " + gameVersion) + "."
                    : title + " has no version " + wanted + " for this server. Versions that fit: "
                    + numbers(versions) + ".");
        }

        JsonObject file = null;
        for (JsonElement f : version.getAsJsonArray("files")) {
            JsonObject o = f.getAsJsonObject();
            if (o.get("filename").getAsString().endsWith(".jar") && (file == null || o.get("primary").getAsBoolean())) {
                file = o;
            }
        }
        if (file == null) {
            return ToolResult.error(title + " " + version.get("version_number").getAsString() + " has no jar file.");
        }
        String name = file.get("filename").getAsString();
        String url = file.get("url").getAsString();
        if (!FILE.matcher(name).matches()) {
            return ToolResult.error("The file name " + name + " is not safe to use.");
        }
        if (downloadHosts.stream().noneMatch(url::startsWith)) {
            return ToolResult.error("The download is not on Modrinth's servers: " + url);
        }

        // the jars of the same project that are installed now
        Map<String, Path> jars = Modrinth.jars(pluginsDir);
        JsonObject installed = jars.isEmpty() ? new JsonObject() : modrinth.versionsOf(jars.keySet());
        List<Path> old = new ArrayList<>();
        for (Map.Entry<String, Path> jar : jars.entrySet()) {
            JsonObject v = installed.has(jar.getKey()) ? installed.getAsJsonObject(jar.getKey()) : null;
            if (v != null && v.get("project_id").getAsString().equals(projectId)) {
                if (v.get("id").getAsString().equals(version.get("id").getAsString())) {
                    return ToolResult.ok(title + " " + version.get("version_number").getAsString()
                            + " is already installed (" + jar.getValue().getFileName() + "). Nothing was changed.");
                }
                old.add(jar.getValue());
            }
        }
        Path target = pluginsDir.resolve(name);
        if (Files.exists(target) && !old.contains(target)) {
            return ToolResult.error(name + " already exists and is not from this project. Nothing was changed.");
        }

        Path part = pluginsDir.resolve(name + ".part");
        modrinth.download(url, part);
        try {
            String sha512 = file.getAsJsonObject("hashes").get("sha512").getAsString();
            if (!Modrinth.hash(part, "SHA-512").equalsIgnoreCase(sha512)) {
                throw new IOException("the downloaded file does not match its hash");
            }
            List<String> moved = new ArrayList<>();
            if (!old.isEmpty()) {
                Path dir = oldJars.resolve(STAMP.format(LocalDateTime.now()));
                Files.createDirectories(dir);
                for (Path o : old) {
                    Files.move(o, dir.resolve(o.getFileName()), StandardCopyOption.REPLACE_EXISTING);
                    moved.add(o.getFileName().toString());
                }
                moved.replaceAll(m -> m + " -> " + pluginsDir.getParent().relativize(dir.resolve(m)).toString()
                        .replace('\\', '/'));
            }
            Files.move(part, target, StandardCopyOption.REPLACE_EXISTING);

            StringBuilder s = new StringBuilder();
            s.append(old.isEmpty() ? "Installed " : "Updated ").append(title).append(' ')
                    .append(version.get("version_number").getAsString()).append(" (").append(name).append(").\n");
            moved.forEach(m -> s.append("Moved the old jar: ").append(m).append('\n'));
            List<String> deps = dependencies(version);
            if (!deps.isEmpty()) {
                s.append("It needs: ").append(String.join(", ", deps))
                        .append(". Check that they are installed (list_" + noun + "s).\n");
            }
            s.append("Restart the server to load it (the old version keeps running until then).");
            return ToolResult.ok(s.toString());
        } finally {
            Files.deleteIfExists(part);
        }
    }

    private static JsonObject pick(JsonArray versions, String wanted) {
        JsonObject firstAny = null;
        for (JsonElement e : versions) {
            JsonObject v = e.getAsJsonObject();
            if (!wanted.isEmpty()) {
                if (v.get("version_number").getAsString().equalsIgnoreCase(wanted)) {
                    return v;
                }
                continue;
            }
            if ("release".equals(v.get("version_type").getAsString())) {
                return v;
            }
            if (firstAny == null) {
                firstAny = v;
            }
        }
        return wanted.isEmpty() ? firstAny : null;
    }

    private static String numbers(JsonArray versions) {
        List<String> n = new ArrayList<>();
        for (int i = 0; i < Math.min(10, versions.size()); i++) {
            n.add(versions.get(i).getAsJsonObject().get("version_number").getAsString());
        }
        return n.isEmpty() ? "none" : String.join(", ", n);
    }

    private List<String> dependencies(JsonObject version) throws IOException, InterruptedException {
        List<String> ids = new ArrayList<>();
        if (version.has("dependencies")) {
            for (JsonElement d : version.getAsJsonArray("dependencies")) {
                JsonObject o = d.getAsJsonObject();
                if ("required".equals(o.get("dependency_type").getAsString()) && o.has("project_id")
                        && !o.get("project_id").isJsonNull()) {
                    ids.add(o.get("project_id").getAsString());
                }
            }
        }
        if (ids.isEmpty()) {
            return ids;
        }
        List<String> names = new ArrayList<>();
        for (JsonElement p : modrinth.get("/projects?ids=" + Modrinth.json(ids)).getAsJsonArray()) {
            JsonObject o = p.getAsJsonObject();
            names.add(o.get("title").getAsString() + " (" + o.get("slug").getAsString().toLowerCase(Locale.ROOT) + ")");
        }
        return names;
    }
}
