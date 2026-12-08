package sh.aki.craftmcp.common;

import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.Set;

/**
 * How freely the AI may act on a server, from least to most: look only, ask before commands and dangerous actions,
 * ask only before dangerous actions, or never ask. Chosen on the dashboard, up to the server's {@code max-mode}.
 */
public enum Mode {
    /** Look and investigate only. */
    READ,
    /** Config changes run; commands and dangerous actions wait for approval. */
    ASK,
    /** Config changes and commands run; dangerous actions wait for approval. */
    AUTO,
    /** Everything runs without asking. */
    FULL;

    public String id() {
        return name().toLowerCase(Locale.ROOT);
    }

    public static Mode parse(String s) {
        return valueOf(s.trim().toUpperCase(Locale.ROOT));
    }

    /** Whether a call of this level may run at all. */
    public boolean allows(Level level) {
        return this != READ || level == Level.READ;
    }

    /** Whether a call of this level waits for a person to approve it. */
    public boolean needsApproval(Level level) {
        return switch (this) {
            case READ, FULL -> false;
            case ASK -> level == Level.COMMAND || level == Level.DANGEROUS;
            case AUTO -> level == Level.DANGEROUS;
        };
    }

    /** The levels that may run, for older relays and the dashboard. */
    public List<String> levels() {
        return Arrays.stream(Level.values()).filter(this::allows).map(Level::id).toList();
    }

    /** The lower of two modes. */
    public Mode atMost(Mode max) {
        return compareTo(max) <= 0 ? this : max;
    }

    /** The mode closest to an older config's {@code allowed-levels}. */
    public static Mode fromLevels(Set<Level> levels) {
        if (levels.contains(Level.COMMAND) || levels.contains(Level.DANGEROUS)) {
            return AUTO;
        }
        return levels.contains(Level.MODIFY) ? ASK : READ;
    }
}
