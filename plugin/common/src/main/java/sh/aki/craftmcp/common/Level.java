package sh.aki.craftmcp.common;

import java.util.Locale;

/** How much a tool call may change. Each connection is allowed some levels; dangerous calls also need approval. */
public enum Level {
    READ, MODIFY, COMMAND, DANGEROUS;

    public String id() {
        return name().toLowerCase(Locale.ROOT);
    }

    public static Level parse(String s) {
        return valueOf(s.trim().toUpperCase(Locale.ROOT));
    }
}
