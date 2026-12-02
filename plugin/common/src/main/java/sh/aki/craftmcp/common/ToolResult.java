package sh.aki.craftmcp.common;

/** What the AI sees. Errors are explained in {@code text}, so the AI can correct itself. */
public record ToolResult(boolean error, String text) {

    public static ToolResult ok(String text) {
        return new ToolResult(false, text);
    }

    public static ToolResult error(String text) {
        return new ToolResult(true, text);
    }
}
