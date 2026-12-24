package sh.aki.craftmcp.common;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;

import java.io.IOException;
import java.io.InputStream;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.DirectoryStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.HexFormat;

/** A small client for the Modrinth API, for finding and downloading plugins. */
public final class Modrinth extends PluginSite {

    public static final String API = "https://api.modrinth.com/v2";

    public Modrinth(String api, String pluginVersion) {
        super("Modrinth", api, pluginVersion);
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
