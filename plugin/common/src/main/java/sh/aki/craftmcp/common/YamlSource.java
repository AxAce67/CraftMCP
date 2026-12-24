package sh.aki.craftmcp.common;

import org.yaml.snakeyaml.Yaml;
import org.yaml.snakeyaml.nodes.Node;

import java.io.IOException;
import java.io.StringReader;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;

/**
 * The config, read with SnakeYAML (Velocity ships it, the Fabric mod bundles it). Keys missing from it come from
 * the bundled config.
 */
public final class YamlSource implements Settings.Source {

    private final Map<?, ?> root;
    private final Map<?, ?> defaults;

    public YamlSource(Map<?, ?> root, Map<?, ?> defaults) {
        this.root = root;
        this.defaults = defaults;
    }

    private Object get(String path) {
        Object v = find(root, path);
        return v != null ? v : find(defaults, path);
    }

    private static Object find(Map<?, ?> root, String path) {
        Object at = root;
        for (String part : path.split("\\.")) {
            if (!(at instanceof Map<?, ?> m)) {
                return null;
            }
            at = m.get(part);
        }
        return at;
    }

    @Override
    public String getString(String path, String fallback) {
        Object v = get(path);
        return v == null || v instanceof Map || v instanceof List ? fallback : v.toString();
    }

    @Override
    public int getInt(String path, int fallback) {
        Object v = get(path);
        if (v instanceof Number n) {
            return n.intValue();
        }
        try {
            return v == null ? fallback : Integer.parseInt(v.toString().trim());
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    @Override
    public List<String> getStringList(String path) {
        return get(path) instanceof List<?> l ? l.stream().filter(x -> x != null).map(Object::toString).toList() : List.of();
    }

    /** Why YAML text is invalid, or null. Only builds the node tree, so no objects are created from the text. */
    public static String check(String text) {
        try {
            for (Node ignored : new Yaml().composeAll(new StringReader(text))) {
                // reading each document is the check
            }
            return null;
        } catch (RuntimeException e) {
            return e.getMessage() == null ? "invalid YAML" : e.getMessage();
        }
    }

    /** Why the config file cannot be used, or null: it is missing (it is made anew) or fine. */
    public static String mistake(Path file) {
        try {
            String text = Files.readString(file);
            String wrong = check(text);
            if (wrong != null) {
                return wrong;
            }
            Object loaded = new Yaml().load(new StringReader(text)); // null: empty, or only comments
            return loaded == null || loaded instanceof Map ? null : "it is not a list of settings";
        } catch (NoSuchFileException e) {
            return null;
        } catch (IOException | RuntimeException e) {
            return e.toString();
        }
    }

    /** The top level of a YAML document as a map (empty when it is not one). */
    public static Map<?, ?> map(String text) {
        Object loaded = new Yaml().load(new StringReader(text));
        return loaded instanceof Map<?, ?> m ? m : Map.of();
    }
}
