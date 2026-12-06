package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import org.bukkit.Bukkit;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.util.concurrent.CompletableFuture;
import java.util.function.Supplier;

abstract class BaseTool extends SimpleTool {

    BaseTool(String name, Level level, String description, JsonObject schema) {
        super(name, level, description, schema);
    }

    /** Runs on the server thread and completes with the result. */
    static <T> CompletableFuture<T> onMain(Plugin plugin, Supplier<T> work) {
        CompletableFuture<T> f = new CompletableFuture<>();
        Bukkit.getScheduler().runTask(plugin, () -> {
            try {
                f.complete(work.get());
            } catch (RuntimeException e) {
                f.completeExceptionally(e);
            }
        });
        return f;
    }
}
