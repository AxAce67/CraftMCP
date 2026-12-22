package sh.aki.craftmcp.common;

import java.util.ArrayList;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * Hides secret values (passwords, tokens, keys, webhook URLs) before a config file is shown to the AI, and puts
 * them back when the AI writes the file, so the AI never sees them and cannot lose them.
 *
 * <p>Works on YAML ({@code key: value}), JSON and properties ({@code key=value}) files, which is what server and
 * plugin configs use: values on one line, blocks and lists below a key, and pairs inside {@code {...}} or a URL. A
 * hidden value is shown as {@code <hidden:N>}, N counting from the top of the file.
 */
public final class Secrets {

    private static final Pattern LINE = Pattern.compile("^(\\s*-?\\s*[\"']?)([A-Za-z0-9_.\\-]+)([\"']?\\s*[:=]\\s*)(.*)$");
    private static final Pattern SECRET_KEY = Pattern.compile(
            "(?i).*(password|passwd|secret|token|api[-_]?key|private[-_]?key|webhook|credential|auth[-_.]?(key|code|token)|authorization|bearer|forwarding[-_]?secret|rcon\\.password|license).*");
    /** Keys whose children are all secrets, whatever they are called. */
    private static final Pattern SECRET_GROUP = Pattern.compile("(?i).*(passwords|secrets|tokens|api[-_]?keys|private[-_]?keys|credentials)$");
    /** Keys that name where a secret is kept (a file or a path), not the secret itself. */
    private static final Pattern LOCATION_KEY = Pattern.compile("(?i).*[-_.](file|path|dir|folder)$");
    /** Values that hold nothing secret, and that the AI needs to see: switches and empty ones. */
    private static final Pattern PLAIN = Pattern.compile("(?i)([\"']?(true|false|yes|no|on|off)[\"']?|''|\"\"|\\[\\s*]|\\{\\s*}|null|~),?");
    /** The start of a YAML block whose text is on the lines below. */
    private static final Pattern BLOCK = Pattern.compile("[|>][-+0-9]*(\\s+#.*)?");
    /** A list item that is a value, not a {@code key: value} pair. */
    private static final Pattern ITEM = Pattern.compile("\\s*-\\s+(?![\"']?[A-Za-z0-9_.\\-]+[\"']?\\s*:(\\s|$)).*");
    private static final Pattern PLACEHOLDER = Pattern.compile("<hidden:(\\d+)>");

    /** A pair inside braces or a URL's query. */
    private static final Pattern PAIR = Pattern.compile("(?<=[{,?&;\\s])[\"']?([A-Za-z0-9_.\\-]+)[\"']?\\s*[:=]\\s*"
            + "(\"(?:[^\"\\\\]|\\\\.)*\"|'(?:[^']|'')*'|\\[[^\\]]*]|[^\\s,{}\\[\\]\"'&;][^\\s,{}\\[\\]\"'&;]*)");
    /** Webhook addresses work without a password: whoever has one can post. */
    private static final Pattern WEBHOOK = Pattern.compile("(?i)((?:discord(?:app)?\\.com/api/(?:v\\d+/)?webhooks|hooks\\.slack\\.com/services)/)([^\\s\"',<>]+)");
    /** The password of {@code scheme://user:password@host}. */
    private static final Pattern USER_INFO = Pattern.compile("(://[^/\\s:@\"']*:)([^@/\\s\"'<>]+)(?=@)");
    /** The key right before a placeholder. */
    private static final Pattern KEY_BEFORE = Pattern.compile("([A-Za-z0-9_.\\-]+)[\"']?\\s*[:=]\\s*$");

    /** The text to show, and the hidden values by number. */
    public record Redacted(String text, List<String> hidden) {
    }

    /**
     * One hidden value and where it belongs: under {@code key}, right after {@code lead}. An empty lead means the
     * placeholder is the key's whole value.
     */
    private record Hidden(String key, String lead, String value) {
        boolean fits(String before, String lineKey) {
            if (!lead.isEmpty()) {
                return lineKey.equals(key) && before.endsWith(lead);
            }
            Matcher m = KEY_BEFORE.matcher(before);
            return m.find() && m.group(1).equals(key);
        }
    }

    private Secrets() {
    }

    public static boolean isSecretKey(String key) {
        return SECRET_KEY.matcher(key).matches() && !LOCATION_KEY.matcher(key).matches();
    }

    public static Redacted redact(String text) {
        List<Hidden> hidden = new ArrayList<>();
        String shown = scan(text, hidden);
        return new Redacted(shown, hidden.stream().map(Hidden::value).toList());
    }

    private static String scan(String text, List<Hidden> hidden) {
        String[] lines = text.split("\n", -1);
        StringBuilder out = new StringBuilder(text.length());
        String key = "";
        int group = -1; // the column of the SECRET_GROUP key the lines are under, or -1
        for (int i = 0; i < lines.length; i++) {
            // Files saved on Windows end their lines with \r\n.
            String cr = lines[i].endsWith("\r") ? "\r" : "";
            String line = lines[i].substring(0, lines[i].length() - cr.length());
            Matcher m = LINE.matcher(line);
            boolean pair = isPair(m);
            int column = pair ? column(m) : indent(line);
            if (group >= 0 && !line.isBlank() && column <= group) {
                group = -1;
            }
            if (pair) {
                key = m.group(2);
            }
            if (pair && (isSecretKey(key) || group >= 0)) {
                String value = m.group(4).strip();
                int end = lastLine(lines, i, column, value);
                if (end >= 0) {
                    StringBuilder all = new StringBuilder(m.group(4));
                    if (end > i) {
                        all.append(cr);
                    }
                    for (int j = i + 1; j <= end; j++) {
                        all.append('\n').append(lines[j]);
                    }
                    cr = lines[end].endsWith("\r") ? "\r" : "";
                    if (end > i && !cr.isEmpty()) {
                        all.setLength(all.length() - 1);
                    }
                    hidden.add(new Hidden(key, "", all.toString()));
                    String start = line.substring(0, m.start(4));
                    out.append(start).append(start.endsWith("=") || start.endsWith(" ") || !value.isEmpty() ? "" : " ")
                            .append("<hidden:").append(hidden.size()).append('>').append(cr).append('\n');
                    i = end;
                    continue;
                }
                if (group < 0 && (value.isEmpty() || value.startsWith("#") || value.equals("{")) && SECRET_GROUP.matcher(key).matches()) {
                    group = column;
                }
            }
            out.append(inline(line, key, hidden)).append(cr).append('\n');
        }
        out.setLength(out.length() - 1);
        return out.toString();
    }

    /** The last line of a secret key's value (the key's own line when it is one line), or -1 when there is nothing to hide. */
    private static int lastLine(String[] lines, int at, int column, String value) {
        if (value.isEmpty() || value.startsWith("#")) {
            int end = -1;
            for (int j = at + 1; j < lines.length; j++) {
                String l = lines[j].stripTrailing();
                if (l.isEmpty() || l.stripLeading().startsWith("#")) {
                    continue;
                }
                if (indent(l) < column || (indent(l) == column && !l.stripLeading().startsWith("-"))) {
                    break;
                }
                if (!ITEM.matcher(l).matches()) {
                    return -1; // a section: its keys are looked at one by one
                }
                end = j;
            }
            return end;
        }
        if (PLAIN.matcher(value).matches() || value.equals("{")) {
            return -1;
        }
        if (value.equals("[")) {
            for (int j = at + 1; j < lines.length; j++) {
                if (lines[j].strip().startsWith("]")) {
                    return j;
                }
            }
        }
        int end = at;
        for (int j = at + 1; j < lines.length; j++) {
            if (lines[j].isBlank()) {
                continue;
            }
            if (indent(lines[j]) <= column) {
                break;
            }
            end = j;
        }
        return end == at && BLOCK.matcher(value).matches() ? -1 : end;
    }

    /** Hides the secrets inside a line whose key is not secret itself. */
    private static String inline(String line, String key, List<Hidden> hidden) {
        int from = firstOf(line, '{', '?');
        String out = line;
        if (from >= 0) {
            StringBuilder s = new StringBuilder();
            Matcher m = PAIR.matcher(line);
            int at = 0;
            for (int next = from; m.find(next); next = m.end()) {
                if (isSecretKey(m.group(1)) && !PLAIN.matcher(m.group(2)).matches()) {
                    hidden.add(new Hidden(m.group(1), "", m.group(2)));
                    s.append(line, at, m.start(2)).append("<hidden:").append(hidden.size()).append('>');
                    at = m.end();
                }
            }
            out = s.append(line, at, line.length()).toString();
        }
        for (Pattern p : List.of(WEBHOOK, USER_INFO)) {
            out = p.matcher(out).replaceAll(r -> {
                hidden.add(new Hidden(key, r.group(1), r.group(2)));
                return Matcher.quoteReplacement(r.group(1) + "<hidden:" + hidden.size() + ">");
            });
        }
        return out;
    }

    /**
     * Puts the original values back into text written by the AI. A placeholder gets the value with its number when it
     * still stands under the same key; otherwise the one value that belongs there. If that is not clear, nothing is
     * written: a wrong guess would overwrite one password with another.
     *
     * @throws IllegalArgumentException if a placeholder cannot be resolved
     */
    public static String restore(String written, String original) {
        List<Hidden> hidden = new ArrayList<>();
        scan(original, hidden);
        StringBuilder out = new StringBuilder(written.length());
        String key = "";
        for (String line : written.split("\n", -1)) {
            Matcher l = LINE.matcher(line.stripTrailing());
            if (isPair(l)) {
                key = l.group(2);
            }
            Matcher p = PLACEHOLDER.matcher(line);
            int at = 0;
            while (p.find()) {
                String before = line.substring(0, p.start());
                Hidden h = find(hidden, p.group(1), before, key);
                String value = h.value();
                int end = p.end();
                if (h.lead().isEmpty()) {
                    String after = line.substring(end).strip();
                    if (!after.isEmpty() && ",}]&;".indexOf(after.charAt(0)) < 0) {
                        throw new IllegalArgumentException("a hidden value placeholder was moved: " + line.strip());
                    }
                    if (value.endsWith(",") && after.startsWith(",")) {
                        value = value.substring(0, value.length() - 1);
                    }
                }
                out.append(value.startsWith("\n") || value.startsWith("\r") ? line.substring(at, p.start()).stripTrailing()
                        : line.substring(at, p.start())).append(value);
                at = end;
            }
            out.append(line, at, line.length()).append('\n');
        }
        out.setLength(out.length() - 1);
        return out.toString();
    }

    private static Hidden find(List<Hidden> hidden, String number, String before, String lineKey) {
        int n = number.length() > 9 ? 0 : Integer.parseInt(number);
        if (n >= 1 && n <= hidden.size() && hidden.get(n - 1).fits(before, lineKey)) {
            return hidden.get(n - 1);
        }
        List<Hidden> fit = hidden.stream().filter(h -> h.fits(before, lineKey)).toList();
        if (fit.isEmpty()) {
            throw new IllegalArgumentException("unknown hidden value <hidden:" + number + "> for " + lineKey
                    + "; write the real value or keep the key name unchanged");
        }
        if (fit.stream().map(Hidden::value).distinct().count() > 1) {
            throw new IllegalArgumentException("<hidden:" + number + "> for " + lineKey
                    + " could be several values; read the file again and keep the numbers as they are");
        }
        return fit.getFirst();
    }

    /** Whether the line is a {@code key: value}, and not an address ({@code https://...}). */
    private static boolean isPair(Matcher line) {
        return line.matches() && !(line.group(3).endsWith(":") && line.group(4).startsWith("//"));
    }

    /** Where the key starts, its quote included: the lines of its value are further right. */
    private static int column(Matcher line) {
        String lead = line.group(1);
        return lead.endsWith("\"") || lead.endsWith("'") ? lead.length() - 1 : lead.length();
    }

    private static int indent(String line) {
        int i = 0;
        while (i < line.length() && Character.isWhitespace(line.charAt(i))) {
            i++;
        }
        return i;
    }

    private static int firstOf(String s, char a, char b) {
        int x = s.indexOf(a), y = s.indexOf(b);
        return x < 0 ? y : y < 0 ? x : Math.min(x, y);
    }
}
