package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.CraftShelf;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Modrinth;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.io.IOException;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.CompletableFuture;

/**
 * Looks up the installed plugin jars on CraftShelf, and the others on Modrinth by their SHA-1, and tells which have a
 * newer version. Only the hashes are sent, and only to Modrinth, when the tool is called.
 */
public final class PluginUpdatesTool extends SimpleTool {

    private final Path pluginsDir;
    private final List<String> loaders;
    private final String gameVersion;
    private final CraftShelf shelf;
    private final Modrinth modrinth;
    private final String noun;

    public PluginUpdatesTool(Path pluginsDir, List<String> loaders, String gameVersion, CraftShelf shelf,
                             Modrinth modrinth) {
        this(pluginsDir, loaders, gameVersion, shelf, modrinth, "plugin");
    }

    /**
     * @param loaders     Modrinth loaders the jars run on, e.g. paper, spigot, bukkit
     * @param gameVersion the Minecraft version to find updates for, or null for any (a proxy)
     * @param noun        "plugin" or "mod": what the jars are, in the tool's name and texts
     */
    public PluginUpdatesTool(Path pluginsDir, List<String> loaders, String gameVersion, CraftShelf shelf,
                             Modrinth modrinth, String noun) {
        super(noun + "_updates", Level.READ, "Checks CraftShelf (shelf.aki.sh) and Modrinth for newer versions of the installed " + noun + "s (for this"
                + (gameVersion == null ? "" : " Minecraft version and") + " server software). Lists each " + noun + " jar"
                + " with its installed and latest version and a link, and the jars neither knows (from"
                + " elsewhere, or built locally). Only the SHA-1 hashes of the jars are sent, and only to Modrinth. Update"
                + " with install_" + noun + ".", Schema.object().build());
        this.pluginsDir = pluginsDir;
        this.loaders = List.copyOf(loaders);
        this.gameVersion = gameVersion;
        this.shelf = shelf;
        this.modrinth = modrinth;
        this.noun = noun;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        return offMain(() -> {
            Map<String, Path> jars;
            try {
                jars = Modrinth.jars(pluginsDir);
            } catch (IOException e) {
                return ToolResult.error("Could not read the " + noun + "s folder: " + e.getMessage());
            }
            if (jars.isEmpty()) {
                return ToolResult.ok("There are no " + noun + " jars in " + pluginsDir.getFileName() + "/.");
            }
            try {
                return ToolResult.ok(check(jars));
            } catch (IOException e) {
                return ToolResult.error("Could not read the jars: " + e.getMessage());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return ToolResult.error("Interrupted.");
            }
        });
    }

    /** What was found on both sites. */
    private static final class Found {
        final List<String> outdated = new ArrayList<>();
        final List<String> upToDate = new ArrayList<>();
        final List<String> unknown = new ArrayList<>();
        final List<String> trouble = new ArrayList<>();
    }

    private String check(Map<String, Path> jars) throws IOException, InterruptedException {
        Found found = new Found();
        // CraftShelf first: what is on both is kept up to date there.
        Map<String, Path> rest = new LinkedHashMap<>(jars);
        Map<String, Path> bySha256 = new LinkedHashMap<>();
        for (Path jar : jars.values()) {
            bySha256.put(Modrinth.hash(jar, "SHA-256"), jar);
        }
        try {
            rest.values().removeAll(onShelf(bySha256, found));
        } catch (IOException | RuntimeException e) {
            found.trouble.add("Could not reach CraftShelf: " + e.getMessage());
        }
        if (!rest.isEmpty()) {
            try {
                onModrinth(rest, found);
            } catch (IOException | RuntimeException e) {
                found.trouble.add("Could not reach Modrinth: " + e.getMessage());
            }
        }
        return text(found);
    }

    /** Reports the jars CraftShelf has, and returns them. */
    private Set<Path> onShelf(Map<String, Path> bySha256, Found found) throws IOException, InterruptedException {
        Set<Path> known = new LinkedHashSet<>();
        for (Map.Entry<String, String> project : shelf.projects(loaders).entrySet()) {
            List<CraftShelf.Entry> files = shelf.files(project.getKey(), project.getValue());
            for (CraftShelf.Entry have : files) {
                Path jar = bySha256.get(have.sha256());
                if (jar == null || !known.add(jar)) {
                    continue;
                }
                CraftShelf.Entry newest = CraftShelf.newest(files, loaders, gameVersion);
                if (newest != null && newest.order() < have.order()) {
                    found.outdated.add(String.format(Locale.ROOT, "%s (%s, project https://shelf.aki.sh/p/%s): %s -> %s,"
                                    + " released %s, %s", have.project(), jar.getFileName(), have.slug(), have.version(),
                            newest.version(), newest.date().substring(0, 10), newest.page()));
                } else {
                    found.upToDate.add(have.project() + " " + have.version() + " (" + jar.getFileName() + ")");
                }
            }
        }
        return known;
    }

    private void onModrinth(Map<String, Path> jars, Found found) throws IOException, InterruptedException {
        JsonObject current = modrinth.versionsOf(jars.keySet());

        JsonObject body = new JsonObject();
        JsonArray hashes = new JsonArray();
        jars.keySet().forEach(hashes::add);
        body.add("hashes", hashes);
        body.addProperty("algorithm", "sha1");
        JsonArray l = new JsonArray();
        loaders.forEach(l::add);
        body.add("loaders", l);
        if (gameVersion != null) {
            JsonArray g = new JsonArray();
            g.add(gameVersion);
            body.add("game_versions", g);
        }
        JsonObject latest = modrinth.post("/version_files/update", body);

        Set<String> ids = new LinkedHashSet<>();
        current.entrySet().forEach(e -> ids.add(e.getValue().getAsJsonObject().get("project_id").getAsString()));
        Map<String, JsonObject> projects = new LinkedHashMap<>();
        if (!ids.isEmpty()) {
            for (JsonElement p : modrinth.get("/projects?ids=" + Modrinth.json(List.copyOf(ids))).getAsJsonArray()) {
                projects.put(p.getAsJsonObject().get("id").getAsString(), p.getAsJsonObject());
            }
        }

        for (Map.Entry<String, Path> jar : jars.entrySet()) {
            String file = jar.getValue().getFileName().toString();
            JsonObject installed = current.has(jar.getKey()) ? current.getAsJsonObject(jar.getKey()) : null;
            if (installed == null) {
                found.unknown.add(file);
                continue;
            }
            JsonObject project = projects.get(installed.get("project_id").getAsString());
            String name = project != null ? project.get("title").getAsString() : installed.get("project_id").getAsString();
            String slug = project != null ? project.get("slug").getAsString() : installed.get("project_id").getAsString();
            String have = installed.get("version_number").getAsString();
            JsonObject newest = latest.has(jar.getKey()) ? latest.getAsJsonObject(jar.getKey()) : null;
            if (newest != null && !newest.get("id").getAsString().equals(installed.get("id").getAsString())
                    && newest.get("date_published").getAsString().compareTo(installed.get("date_published").getAsString()) > 0) {
                found.outdated.add(String.format(Locale.ROOT, "%s (%s, project %s): %s -> %s, released %s,"
                                + " https://modrinth.com/" + noun + "/%s/version/%s", name, file, slug, have,
                        newest.get("version_number").getAsString(),
                        newest.get("date_published").getAsString().substring(0, 10), slug,
                        newest.get("version_number").getAsString()));
            } else {
                found.upToDate.add(name + " " + have + " (" + file + ")");
            }
        }
    }

    private String text(Found found) {
        StringBuilder s = new StringBuilder();
        s.append(found.outdated.isEmpty() ? "No updates found" : "Updates available (" + found.outdated.size() + ")");
        if (gameVersion != null) {
            s.append(" for Minecraft ").append(gameVersion);
        }
        s.append(":\n");
        found.outdated.forEach(x -> s.append("  ").append(x).append('\n'));
        if (!found.upToDate.isEmpty()) {
            s.append("Up to date:\n");
            found.upToDate.forEach(x -> s.append("  ").append(x).append('\n'));
        }
        if (!found.unknown.isEmpty()) {
            s.append("Not on CraftShelf or Modrinth (check them by hand):\n");
            found.unknown.forEach(x -> s.append("  ").append(x).append('\n'));
        }
        found.trouble.forEach(x -> s.append(x).append(". Newer versions there are not shown.\n"));
        return s.toString().strip();
    }
}
