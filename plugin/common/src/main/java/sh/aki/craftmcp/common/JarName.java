package sh.aki.craftmcp.common;

import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Path;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.zip.ZipEntry;
import java.util.zip.ZipException;
import java.util.zip.ZipFile;

/** The name a plugin or mod jar gives itself, to tell that two jars are versions of the same one. */
public final class JarName {

    private static final String[] FILES = {"paper-plugin.yml", "plugin.yml", "velocity-plugin.json", "fabric.mod.json",
            "META-INF/neoforge.mods.toml"};
    private static final Pattern YAML = Pattern.compile("(?m)^name:\\s*[\"']?([^\"'\\s#]+)");
    private static final Pattern JSON = Pattern.compile("\"id\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern TOML = Pattern.compile("(?m)^\\s*modId\\s*=\\s*[\"']([^\"']+)");
    private static final int MOST = 256 * 1024;

    private JarName() {
    }

    /** Such as "plugin.yml:TickCapacity", or null when the jar does not say. */
    public static String of(Path jar) throws IOException {
        try (ZipFile z = new ZipFile(jar.toFile())) {
            for (String file : FILES) {
                ZipEntry e = z.getEntry(file);
                if (e == null) {
                    continue;
                }
                String text;
                try (InputStream in = z.getInputStream(e)) {
                    text = new String(in.readNBytes(MOST), StandardCharsets.UTF_8);
                }
                Matcher m = (file.endsWith(".yml") ? YAML : file.endsWith(".toml") ? TOML : JSON).matcher(text);
                if (m.find()) {
                    // a plugin may move from plugin.yml to paper-plugin.yml and stay the same plugin
                    return (file.endsWith(".yml") ? "plugin.yml" : file) + ":" + m.group(1);
                }
            }
            return null;
        } catch (ZipException e) {
            return null;
        }
    }
}
