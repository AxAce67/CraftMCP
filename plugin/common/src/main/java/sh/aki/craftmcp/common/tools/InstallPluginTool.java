package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.CraftShelf;
import sh.aki.craftmcp.common.JarName;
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
 * Installs or updates a plugin from CraftShelf or Modrinth: downloads the jar, checks its hash, and moves the old jar of the same
 * plugin out of the plugins folder. Takes effect when the server restarts. Always needs approval.
 */
public final class InstallPluginTool extends SimpleTool {

    private static final Pattern URL = Pattern.compile("modrinth\\.com/(?:plugin|mod|project)/([A-Za-z0-9_-]+)");
    private static final Pattern SHELF_URL = Pattern.compile("^https://shelf\\.aki\\.sh/(?:en/)?p/([a-z0-9-]+)(?:[/?#].*)?$");
    private static final Pattern ID = Pattern.compile("[A-Za-z0-9_-]{2,64}");
    private static final Pattern FILE = Pattern.compile("[A-Za-z0-9._+-]{1,120}\\.jar");
    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");

    private final Path pluginsDir;
    private final Path oldJars;
    private final List<String> loaders;
    private final String gameVersion;
    private final CraftShelf shelf;
    private final Modrinth modrinth;
    private final List<String> downloadHosts;
    private final String noun;

    public InstallPluginTool(Path pluginsDir, Path oldJars, List<String> loaders, String gameVersion, CraftShelf shelf,
                             Modrinth modrinth, List<String> downloadHosts) {
        this(pluginsDir, oldJars, loaders, gameVersion, shelf, modrinth, downloadHosts, "plugin");
    }

    /**
     * @param oldJars       where replaced jars are moved, outside the plugins folder's top level
     * @param downloadHosts URL prefixes downloads may come from
     * @param noun          "plugin" or "mod": what the jars are, in the tool's name and texts
     */
    public InstallPluginTool(Path pluginsDir, Path oldJars, List<String> loaders, String gameVersion, CraftShelf shelf,
                             Modrinth modrinth, List<String> downloadHosts, String noun) {
        super("install_" + noun, Level.DANGEROUS, "Installs a " + noun + " from CraftShelf (shelf.aki.sh) or Modrinth, or updates one to its newest (or a"
                + " given) version" + (gameVersion == null ? "" : " for this Minecraft version") + ". The jar's hash is"
                + " checked, the old jar of the same " + noun + " is moved to " + oldJars.getFileName() + "/ (it can be put"
                + " back by hand), and the server must be restarted to load it. Needs an admin's approval. Find the"
                + " project with " + noun + "_updates, on shelf.aki.sh or on modrinth.com. A name that is on both is taken from"
                + " CraftShelf; give the URL to choose. Required dependencies are listed in the result.",
                Schema.object()
                        .string("project", "The project: its slug (e.g. \"luckperms\") or URL on CraftShelf or Modrinth, or its"
                                + " Modrinth id.", true)
                        .string("version", "A version number, e.g. \"5.4.145\" (default: the newest release).", false)
                        .build());
        // Absolute, so the paths in the result can be worked out whatever the platform passed (Paper's are relative).
        this.pluginsDir = pluginsDir.toAbsolutePath().normalize();
        this.oldJars = oldJars.toAbsolutePath().normalize();
        this.loaders = List.copyOf(loaders);
        this.gameVersion = gameVersion;
        this.shelf = shelf;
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
        Matcher shelf = SHELF_URL.matcher(s);
        if (shelf.matches()) {
            return shelf.group(1);
        }
        Matcher m = URL.matcher(s);
        if (m.find()) {
            return m.group(1);
        }
        if (!ID.matcher(s).matches()) {
            throw new IllegalArgumentException("project must be a slug, a CraftShelf or Modrinth URL, or a Modrinth id");
        }
        return s;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String raw = Schema.string(args, "project", "").trim();
        String project = project(raw);
        boolean onShelf = SHELF_URL.matcher(raw).matches();
        boolean onModrinth = !onShelf && URL.matcher(raw).find();
        String wanted = Schema.string(args, "version", "").trim();
        return offMain(() -> {
            try {
                return install(project, wanted, onShelf, onModrinth);
            } catch (IOException e) {
                return ToolResult.error("Could not install: " + e.getMessage() + ". Nothing was changed.");
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return ToolResult.error("Interrupted. Nothing was changed.");
            }
        });
    }

    private ToolResult install(String slug, String wanted, boolean onShelf, boolean onModrinth)
            throws IOException, InterruptedException {
        String trouble = "";
        if (!onModrinth) {
            List<CraftShelf.Entry> files = null;
            try {
                files = shelf.files(slug.toLowerCase(Locale.ROOT));
            } catch (IOException | RuntimeException e) {
                if (onShelf) {
                    throw e;
                }
                trouble = "CraftShelf could not be asked (" + e.getMessage() + "), so this is from Modrinth.\n";
            }
            if (files != null) {
                return fromShelf(files, wanted);
            }
            if (onShelf) {
                return ToolResult.error("There is no CraftShelf project " + slug + ".");
            }
        }
        ToolResult r = fromModrinth(slug, wanted);
        return trouble.isEmpty() ? r : r.error() ? ToolResult.error(trouble + r.text()) : ToolResult.ok(trouble + r.text());
    }

    private ToolResult fromShelf(List<CraftShelf.Entry> files, String wanted) throws IOException, InterruptedException {
        List<CraftShelf.Entry> fitting = files.stream().filter(f -> f.fits(loaders, gameVersion)).toList();
        CraftShelf.Entry file = wanted.isEmpty() ? CraftShelf.newest(files, loaders, gameVersion)
                : fitting.stream().filter(f -> f.version().equalsIgnoreCase(wanted)).findFirst().orElse(null);
        if (file == null) {
            return ToolResult.error("CraftShelf has no " + (wanted.isEmpty() ? "version" : "version " + wanted) + " of this "
                    + noun + " for " + String.join("/", loaders) + (gameVersion == null ? "" : " on Minecraft " + gameVersion)
                    + ". Versions that fit: " + (fitting.isEmpty() ? "none"
                    : String.join(", ", fitting.stream().map(CraftShelf.Entry::version).distinct().limit(10).toList())) + ".");
        }
        if (!FILE.matcher(file.file()).matches()) {
            return ToolResult.error("The file name " + file.file() + " is not safe to use.");
        }
        if (downloadHosts.stream().noneMatch(file.url()::startsWith)) {
            return ToolResult.error("The download is not on CraftShelf: " + file.url());
        }

        List<Path> installed = new ArrayList<>(Modrinth.jars(pluginsDir).values());
        List<Path> old = new ArrayList<>();
        for (Path jar : installed) {
            String sha256 = Modrinth.hash(jar, "SHA-256");
            if (sha256.equalsIgnoreCase(file.sha256())) {
                return ToolResult.ok(file.project() + " " + file.version() + " is already installed (" + jar.getFileName()
                        + "). Nothing was changed.");
            }
            if (files.stream().anyMatch(f -> f.sha256().equalsIgnoreCase(sha256))) {
                old.add(jar);
            }
        }
        Path part = pluginsDir.resolve(file.file() + ".part");
        shelf.download(file.url(), part);
        try {
            if (!Modrinth.hash(part, "SHA-256").equalsIgnoreCase(file.sha256())) {
                throw new IOException("the downloaded file does not match its hash");
            }
            // One built by hand or from elsewhere is replaced too: two jars of one plugin do not load together.
            String name = JarName.of(part);
            for (Path jar : installed) {
                if (name != null && !old.contains(jar) && name.equals(JarName.of(jar))) {
                    old.add(jar);
                }
            }
            Path target = pluginsDir.resolve(file.file());
            if (Files.exists(target) && !old.contains(target)) {
                return ToolResult.error(file.file() + " already exists and is not from this project. Nothing was changed.");
            }
            return ToolResult.ok(swap(part, target, old, file.project() + " " + file.version(), "CraftShelf", List.of()));
        } finally {
            Files.deleteIfExists(part);
        }
    }

    /** Puts the checked download in place of the old jars, and says what was done. */
    private String swap(Path part, Path target, List<Path> old, String what, String site, List<String> needs)
            throws IOException {
        List<String> moved = JarSwap.replace(part, target, old, oldJars.resolve(STAMP.format(LocalDateTime.now())),
                pluginsDir.getParent() == null ? pluginsDir : pluginsDir.getParent());
        StringBuilder s = new StringBuilder();
        s.append(old.isEmpty() ? "Installed " : "Updated ").append(what).append(" (").append(target.getFileName())
                .append(") from ").append(site).append(".\n");
        moved.forEach(m -> s.append("Moved the old jar: ").append(m).append('\n'));
        if (!needs.isEmpty()) {
            s.append("It needs: ").append(String.join(", ", needs)).append(". Check that they are installed (list_")
                    .append(noun).append("s).\n");
        }
        return s.append("Restart the server to load it (the old version keeps running until then).").toString();
    }

    private ToolResult fromModrinth(String slug, String wanted) throws IOException, InterruptedException {
        JsonElement p = modrinth.getOrNull("/project/" + slug);
        if (p == null) {
            return ToolResult.error("There is no CraftShelf or Modrinth project " + slug + ".");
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
            // Asked before anything is moved: if Modrinth fails here, nothing was changed.
            List<String> needs = dependencies(version);
            return ToolResult.ok(swap(part, target, old, title + " " + version.get("version_number").getAsString(),
                    "Modrinth", needs));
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
