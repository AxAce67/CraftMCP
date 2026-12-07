package sh.aki.craftmcp.common;

import java.util.List;
import java.util.Locale;

/** Recognises commands that need approval: they hand out power, stop the server or destroy things. */
public final class CommandPolicy {

    public static final List<String> DEFAULT_DANGEROUS = List.of(
            "op", "deop", "stop", "restart", "reload", "rl", "ban", "ban-ip", "pardon", "pardon-ip", "kick",
            "whitelist", "save-off", "kill", "clear", "fill", "clone", "setblock", "execute", "lp", "luckperms",
            "pex", "permissions", "plugman", "worldedit", "we", "/", "mv", "multiverse-core", "difficulty",
            "gamerule", "transfer", "co rollback", "co rb", "co restore", "co rs", "co purge", "co undo",
            "core rollback", "core rb", "core restore", "core rs", "core purge", "core undo",
            "coreprotect rollback", "coreprotect rb", "coreprotect restore", "coreprotect rs", "coreprotect purge",
            "coreprotect undo");

    private final List<String> dangerous;

    public CommandPolicy(List<String> dangerous) {
        this.dangerous = dangerous.stream().map(s -> s.strip().replaceAll("\\s+", " ").toLowerCase(Locale.ROOT)).toList();
    }

    /** The command's label without a leading slash or a namespace, in lower case. */
    public static String label(String command) {
        String c = command.strip();
        while (c.startsWith("/") && c.length() > 1 && c.charAt(1) != '/') {
            c = c.substring(1);
        }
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
        String[] words = command.strip().replaceFirst("^/+", "").split("\\s+");
        if (words.length < 2) {
            return false;
        }
        String sub = words[1].toLowerCase(Locale.ROOT);
        return dangerous.contains(label + " " + sub) || dangerous.contains(bare + " " + sub);
    }
}
