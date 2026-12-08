package sh.aki.craftmcp.common;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Hides secret values (passwords, tokens, keys, webhook URLs) before a config file is shown to the AI, and puts
 * them back when the AI writes the file, so the AI never sees them and cannot lose them.
 *
 * <p>Works line by line on YAML ({@code key: value}) and properties ({@code key=value}) files, which is what
 * server and plugin configs use. A hidden value is shown as {@code <hidden:N>}.
 */
public final class Secrets {

    private static final Pattern LINE = Pattern.compile("^(\\s*-?\\s*[\"']?)([A-Za-z0-9_.\\-]+)([\"']?\\s*[:=]\\s*)(.*)$");
    private static final Pattern SECRET_KEY = Pattern.compile(
            "(?i).*(password|passwd|secret|token|api[-_]?key|private[-_]?key|webhook|credential|auth[-_.]?(key|code|token)|authorization|bearer|forwarding[-_]?secret|rcon\\.password|license).*");
    /** Keys that name where a secret is kept (a file or a path), not the secret itself. */
    private static final Pattern LOCATION_KEY = Pattern.compile("(?i).*[-_.](file|path|dir|folder)$");
    /** Values that are only a switch: never a secret, and the AI needs to see them. */
    private static final Pattern SWITCH = Pattern.compile("(?i)[\"']?(true|false|yes|no|on|off)[\"']?");
    private static final Pattern PLACEHOLDER = Pattern.compile("<hidden:(\\d+)>");

    /** The text to show, and the hidden values by number. */
    public record Redacted(String text, List<String> hidden) {
    }

    private Secrets() {
    }

    public static boolean isSecretKey(String key) {
        return SECRET_KEY.matcher(key).matches() && !LOCATION_KEY.matcher(key).matches();
    }

    public static Redacted redact(String text) {
        List<String> hidden = new ArrayList<>();
        StringBuilder out = new StringBuilder(text.length());
        for (String line : text.split("\n", -1)) {
            Matcher m = LINE.matcher(line);
            String value = m.matches() ? m.group(4).strip() : "";
            if (m.matches() && isSecretKey(m.group(2)) && !value.isEmpty() && !SWITCH.matcher(value).matches() && !value.equals("''") && !value.equals("\"\"")
                    && !value.startsWith("#") && !value.equals("|") && !value.equals(">")) {
                hidden.add(m.group(4));
                out.append(m.group(1)).append(m.group(2)).append(m.group(3)).append("<hidden:").append(hidden.size()).append('>');
            } else {
                out.append(line);
            }
            out.append('\n');
        }
        out.setLength(out.length() - 1);
        return new Redacted(out.toString(), hidden);
    }

    /**
     * Puts the original values back into text written by the AI. Placeholders are matched by key, so they survive
     * reordering; a placeholder whose key is unknown is an error, so nothing is written with a placeholder in it.
     *
     * @throws IllegalArgumentException if a placeholder cannot be resolved
     */
    public static String restore(String written, String original) {
        Map<String, String> byKey = new HashMap<>();
        for (String line : original.split("\n", -1)) {
            Matcher m = LINE.matcher(line);
            if (m.matches() && isSecretKey(m.group(2))) {
                byKey.putIfAbsent(m.group(2), m.group(4));
            }
        }
        StringBuilder out = new StringBuilder(written.length());
        for (String line : written.split("\n", -1)) {
            Matcher m = LINE.matcher(line);
            if (m.matches() && PLACEHOLDER.matcher(m.group(4).strip()).matches()) {
                String value = byKey.get(m.group(2));
                if (value == null) {
                    throw new IllegalArgumentException("unknown hidden value for " + m.group(2)
                            + "; write the real value or keep the key name unchanged");
                }
                out.append(m.group(1)).append(m.group(2)).append(m.group(3)).append(value);
            } else if (PLACEHOLDER.matcher(line).find()) {
                throw new IllegalArgumentException("a hidden value placeholder was moved: " + line.strip());
            } else {
                out.append(line);
            }
            out.append('\n');
        }
        out.setLength(out.length() - 1);
        return out.toString();
    }
}
