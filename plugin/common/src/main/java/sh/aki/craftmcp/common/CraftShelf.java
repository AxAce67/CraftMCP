package sh.aki.craftmcp.common;

import com.google.gson.JsonArray;
import com.google.gson.JsonElement;
import com.google.gson.JsonObject;

import java.io.IOException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * A small client for CraftShelf (shelf.aki.sh), where the author's plugins are. Its list is short, so it is read
 * whole and compared here, without telling it what is installed.
 */
public final class CraftShelf extends PluginSite {

    public static final String API = "https://shelf.aki.sh/api/v1";
    public static final String FILES = "https://shelf.aki.sh/files/";

    /** One file of a version. {@code order} counts back from the newest version, which is 0. */
    public record Entry(String slug, String project, String version, String channel, String date, String page, int order,
                        String file, String url, String sha256, List<String> loaders, List<String> gameVersions) {

        /** Whether it runs on one of the loaders and, unless null, the Minecraft version. */
        public boolean fits(List<String> on, String gameVersion) {
            return loaders.stream().anyMatch(on::contains) && (gameVersion == null || gameVersions.contains(gameVersion));
        }
    }

    public CraftShelf(String api, String pluginVersion) {
        super("CraftShelf", api, pluginVersion);
    }

    /** The projects that have a file for one of these loaders: slug to name. */
    public Map<String, String> projects(List<String> loaders) throws IOException, InterruptedException {
        Map<String, String> found = new LinkedHashMap<>();
        for (JsonElement e : get("/projects").getAsJsonObject().getAsJsonArray("projects")) {
            JsonObject p = e.getAsJsonObject();
            if (strings(p.getAsJsonArray("loaders")).stream().anyMatch(loaders::contains)) {
                found.put(p.get("slug").getAsString(), p.get("name").getAsString());
            }
        }
        return found;
    }

    /** Every jar of a project, the newest version first; null when there is no such project. */
    public List<Entry> files(String slug) throws IOException, InterruptedException {
        JsonElement p = getOrNull("/projects/" + slug);
        if (p == null) {
            return null;
        }
        return files(slug, p.getAsJsonObject().get("name").getAsString());
    }

    public List<Entry> files(String slug, String name) throws IOException, InterruptedException {
        List<Entry> files = new ArrayList<>();
        int order = 0;
        for (JsonElement e : get("/projects/" + slug + "/versions").getAsJsonObject().getAsJsonArray("versions")) {
            JsonObject v = e.getAsJsonObject();
            for (JsonElement f : v.getAsJsonArray("files")) {
                JsonObject o = f.getAsJsonObject();
                if (o.get("name").getAsString().endsWith(".jar")) {
                    files.add(new Entry(slug, name, v.get("number").getAsString(), v.get("channel").getAsString(),
                            v.get("date").getAsString(), v.get("url").getAsString(), order, o.get("name").getAsString(),
                            o.get("url").getAsString(), o.get("sha256").getAsString(),
                            strings(o.getAsJsonArray("loaders")), strings(o.getAsJsonArray("game_versions"))));
                }
            }
            order++;
        }
        return files;
    }

    /** The newest file that fits: of the releases, or of the betas when there is no release. Null when none fits. */
    public static Entry newest(List<Entry> files, List<String> loaders, String gameVersion) {
        Entry any = null;
        for (Entry f : files) {
            if (f.fits(loaders, gameVersion)) {
                if ("release".equals(f.channel())) {
                    return f;
                }
                any = any == null ? f : any;
            }
        }
        return any;
    }

    private static List<String> strings(JsonArray a) {
        List<String> out = new ArrayList<>();
        a.forEach(x -> out.add(x.getAsString()));
        return out;
    }
}
