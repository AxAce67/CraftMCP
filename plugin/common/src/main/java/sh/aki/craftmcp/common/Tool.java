package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;

import java.util.concurrent.CompletableFuture;

/** Something the AI can do on a server. Platforms implement the work; the guard decides whether it may run. */
public interface Tool {

    String name();

    String description();

    /** JSON Schema of the arguments. */
    JsonObject schema();

    /** The level of the tool in general, shown to the relay. */
    Level level();

    /** The level of one call; a command tool may be dangerous for some commands. */
    default Level level(JsonObject args) {
        return level();
    }

    /**
     * What the call would change, shown to whoever is asked to approve it: for a file, a diff with secrets still
     * hidden. Null when there is nothing to show. Must not change anything.
     */
    default String preview(JsonObject args) {
        return null;
    }

    /** Runs the call. May complete on any thread. */
    CompletableFuture<ToolResult> call(JsonObject args, CallContext context);
}
