package sh.aki.craftmcp.common;

import java.util.List;
import java.util.Locale;

/** Recognises commands that need approval: they hand out power, stop the server or destroy things. */
public final class CommandPolicy {

    public static final List<String> DEFAULT_DANGEROUS = List.of(
            "op", "deop", "stop", "restart", "reload", "rl", "ban", "ban-ip", "pardon", "pardon-ip", "kick",
            "whitelist", "save-off", "kill", "clear", "fill", "clone", "setblock", "execute", "lp", "luckperms",
            "pex", "permissions", "plugman", "shutdown", "end", "function", "schedule", "sudo", "esudo", "lpv", "lpb",
            "velocity reload", "worldedit", "we", "/", "mv", "multiverse-core", "difficulty",
            "gamerule", "transfer", "co rollback", "co rb", "co restore", "co rs", "co purge", "co undo",
            "core rollback", "core rb", "core restore", "core rs", "core purge", "core undo",
            "coreprotect rollback", "coreprotect rb", "coreprotect restore", "coreprotect rs", "coreprotect purge",
            "coreprotect undo");

    /**
     * Always dangerous, whatever config.yml lists (an older config may not have them): commands that hand out op or
     * permissions, run commands as someone else, run many commands at once, or stop the server.
     */
    public static final List<String> ALWAYS = List.of(
            "op", "deop", "stop", "restart", "reload", "rl", "shutdown", "end", "execute", "function", "schedule",
            "sudo", "esudo", "lp", "luckperms", "lpv", "lpb", "pex", "permissions", "manuadd", "mangadd", "whitelist",
            "plugman", "velocity reload");

    private final List<String> dangerous;

    public CommandPolicy(List<String> dangerous) {
        this.dangerous = java.util.stream.Stream.concat(dangerous.stream(), ALWAYS.stream())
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
        String label = label(command);
        String bare = label.contains(":") ? label.substring(label.indexOf(':') + 1) : label;
        if (label.startsWith("/") || dangerous.contains(label) || dangerous.contains(bare)) {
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
