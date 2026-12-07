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
 * Looks up the installed plugin jars on Modrinth by their SHA-1 and tells which have a newer version. Only the
 * hashes are sent, and only when the tool is called.
 */
public final class PluginUpdatesTool extends SimpleTool {

    private final Path pluginsDir;
    private final List<String> loaders;
    private final String gameVersion;
    private final Modrinth modrinth;
    private final String noun;

    public PluginUpdatesTool(Path pluginsDir, List<String> loaders, String gameVersion, Modrinth modrinth) {
        this(pluginsDir, loaders, gameVersion, modrinth, "plugin");
    }

    /**
     * @param loaders     Modrinth loaders the jars run on, e.g. paper, spigot, bukkit
     * @param gameVersion the Minecraft version to find updates for, or null for any (a proxy)
     * @param noun        "plugin" or "mod": what the jars are, in the tool's name and texts
     */
    public PluginUpdatesTool(Path pluginsDir, List<String> loaders, String gameVersion, Modrinth modrinth, String noun) {
        super(noun + "_updates", Level.READ, "Checks Modrinth for newer versions of the installed " + noun + "s (for this"
                + (gameVersion == null ? "" : " Minecraft version and") + " server software). Lists each " + noun + " jar"
                + " with its installed and latest version and a link, and the jars Modrinth does not know (from"
                + " elsewhere, or built locally). Only the SHA-1 hashes of the jars are sent to Modrinth. Update"
                + " with install_" + noun + ".", Schema.object().build());
        this.pluginsDir = pluginsDir;
        this.loaders = List.copyOf(loaders);
        this.gameVersion = gameVersion;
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
                return ToolResult.error("Could not reach Modrinth: " + e.getMessage());
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                return ToolResult.error("Interrupted.");
            }
        });
    }

    private String check(Map<String, Path> jars) throws IOException, InterruptedException {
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

        List<String> outdated = new ArrayList<>();
        List<String> upToDate = new ArrayList<>();
        List<String> unknown = new ArrayList<>();
        for (Map.Entry<String, Path> jar : jars.entrySet()) {
            String file = jar.getValue().getFileName().toString();
            JsonObject installed = current.has(jar.getKey()) ? current.getAsJsonObject(jar.getKey()) : null;
            if (installed == null) {
                unknown.add(file);
                continue;
            }
            JsonObject project = projects.get(installed.get("project_id").getAsString());
            String name = project != null ? project.get("title").getAsString() : installed.get("project_id").getAsString();
            String slug = project != null ? project.get("slug").getAsString() : installed.get("project_id").getAsString();
            String have = installed.get("version_number").getAsString();
            JsonObject newest = latest.has(jar.getKey()) ? latest.getAsJsonObject(jar.getKey()) : null;
            if (newest != null && !newest.get("id").getAsString().equals(installed.get("id").getAsString())
                    && newest.get("date_published").getAsString().compareTo(installed.get("date_published").getAsString()) > 0) {
                outdated.add(String.format(Locale.ROOT, "%s (%s, project %s): %s -> %s, released %s,"
                                + " https://modrinth.com/" + noun + "/%s/version/%s", name, file, slug, have,
                        newest.get("version_number").getAsString(),
                        newest.get("date_published").getAsString().substring(0, 10), slug,
                        newest.get("version_number").getAsString()));
            } else {
                upToDate.add(name + " " + have + " (" + file + ")");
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
}
