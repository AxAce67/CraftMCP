package sh.aki.craftmcp.common;

import java.util.Collection;
import java.util.List;
import java.util.Locale;
import java.util.function.Function;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

/** Recognises commands that need approval: they hand out power, stop the server or destroy things. */
public final class CommandPolicy {

    public static final List<String> DEFAULT_DANGEROUS = List.of(
            "op", "deop", "stop", "restart", "reload", "rl", "ban", "ban-ip", "pardon", "pardon-ip", "kick",
            "whitelist", "save-off", "kill", "clear", "fill", "clone", "setblock", "execute", "lp", "luckperms",
            "pex", "permissions", "plugman", "shutdown", "end", "function", "schedule", "sudo", "esudo", "lpv", "lpb",
            "velocity reload", "worldedit", "we", "/", "mv", "multiverse-core", "difficulty",
            "gamerule", "transfer", "worldborder set", "worldborder add", "worldborder center", "fillbiome", "place",
            "damage", "item replace", "item modify", "data remove", "datapack disable", "spigot reload", "paper reload",
            "co rollback", "co rb", "co restore", "co rs", "co purge", "co undo",
            "core rollback", "core rb", "core restore", "core rs", "core purge", "core undo",
            "coreprotect rollback", "coreprotect rb", "coreprotect restore", "coreprotect rs", "coreprotect purge",
            "coreprotect undo");

    /**
     * Always dangerous, whatever config.yml lists (an older config may not have them): commands that hand out op or
     * permissions, run commands as someone else, run many commands at once, or stop the server, and CraftMCP's own
     * (the AI must not answer its own requests).
     */
    public static final List<String> ALWAYS = List.of(
            "op", "deop", "stop", "restart", "reload", "rl", "shutdown", "end", "execute", "function", "schedule",
            "sudo", "esudo", "lp", "luckperms", "lpv", "lpb", "pex", "permissions", "manuadd", "mangadd", "whitelist",
            "plugman", "velocity reload", "craftmcp", "cmcp", "return", "debug function", "datapack enable",
            "data merge", "data modify");

    /** Arguments that carry a command someone or something else runs: a click in chat or a book, a command block. */
    private static final Pattern CARRIES_COMMAND = Pattern.compile("run_command|command_block|\\\\[uUxN]");
    /** {@code $1}, {@code $$1} (required) and {@code $1-} (this argument and the rest) in commands.yml. */
    private static final Pattern ALIAS_ARGUMENT = Pattern.compile("\\$?\\$(\\d{1,3})(-?)");
    private static final int MAX_ALIASES = 5;

    private final List<String> dangerous;

    private final Function<String, Collection<String>> aliases;

    public CommandPolicy(List<String> dangerous) {
        this(dangerous, label -> List.of());
    }

    /**
     * @param aliases what the server runs for a label: the command's real name, or the lines of an alias, in which
     *                {@code $1} stands for the first argument. Empty when the label stands for itself.
     */
    public CommandPolicy(List<String> dangerous, Function<String, Collection<String>> aliases) {
        this.aliases = aliases;
        this.dangerous = Stream.concat(dangerous.stream(), ALWAYS.stream())
                .map(s -> s.strip().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT)).distinct().toList();
    }

    /**
     * The command as it is judged and as it must be run: one leading slash and all space around it gone, however often
     * they repeat, and every kind of space a plain one. The server skips spaces before a command, so anything left
     * there could make it run a command that was not the one judged.
     */
    public static String clean(String command) {
        StringBuilder plain = new StringBuilder(command.length());
        for (char c : command.toCharArray()) {
            plain.append(Character.isWhitespace(c) || Character.isSpaceChar(c) || Character.isISOControl(c) ? ' ' : c);
        }
        String s = plain.toString().strip();
        while (s.startsWith("/") && !s.startsWith("//")) {
            s = s.substring(1).strip();
        }
        return s;
    }

    /** The command's label without a leading slash, in lower case. */
    public static String label(String command) {
        String c = clean(command);
        int space = c.indexOf(' ');
        return (space < 0 ? c : c.substring(0, space)).toLowerCase(Locale.ROOT);
    }

    /**
     * Whether the command needs approval. An entry is a label ({@code op}) or a label and its first argument
     * ({@code co rollback}), for plugins whose commands are only dangerous in part.
     */
    public boolean isDangerous(String command) {
        return isDangerous(command, 0);
    }

    private boolean isDangerous(String command, int depth) {
        if (judge(command)) {
            return true;
        }
        String[] words = clean(command).split(" +");
        for (String line : aliases.apply(words[0].toLowerCase(Locale.ROOT))) {
            boolean name = line.indexOf(' ') < 0 && line.indexOf('$') < 0;
            String real = name ? String.join(" ", line, rest(words, 1)) : fill(line, words);
            if (depth >= MAX_ALIASES || (!real.strip().equalsIgnoreCase(String.join(" ", words))
                    && isDangerous(real, depth + 1))) {
                return true;
            }
        }
        return false;
    }

    private static String rest(String[] words, int from) {
        return from >= words.length ? "" : String.join(" ", List.of(words).subList(from, words.length));
    }

    /** An alias's line with the arguments put in. */
    private static String fill(String line, String[] words) {
        return ALIAS_ARGUMENT.matcher(line).replaceAll(m -> {
            int n = Integer.parseInt(m.group(1));
            return Matcher.quoteReplacement(!m.group(2).isEmpty() ? rest(words, n) : n < words.length ? words[n] : "");
        });
    }

    private boolean judge(String command) {
        String label = label(command);
        String bare = label.contains(":") ? label.substring(label.indexOf(':') + 1) : label;
        if (label.startsWith("/") || bare.startsWith("/") || CARRIES_COMMAND.matcher(command).find() || dangerous.contains(label) || dangerous.contains(bare)) {
            return true;
        }
        String[] words = clean(command).split(" +");
        if (words.length < 2) {
            return false;
        }
        String sub = words[1].toLowerCase(Locale.ROOT);
        return dangerous.contains(label + " " + sub) || dangerous.contains(bare + " " + sub);
    }
}
