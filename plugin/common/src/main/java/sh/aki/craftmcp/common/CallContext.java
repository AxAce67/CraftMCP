package sh.aki.craftmcp.common;

/** Who asked for a call: the AI client's name as reported by the relay. */
public record CallContext(String id, String client) {
}
