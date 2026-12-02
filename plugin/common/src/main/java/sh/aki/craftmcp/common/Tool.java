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

    /** Runs the call. May complete on any thread. */
    CompletableFuture<ToolResult> call(JsonObject args, CallContext context);
}
