package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.util.concurrent.CompletableFuture;
import java.util.function.Supplier;

abstract class BaseTool extends SimpleTool {

    BaseTool(String name, Level level, String description, JsonObject schema) {
        super(name, level, description, schema);
    }

    /** Runs on the server thread (the global region on Folia) and completes with the result. */
    static <T> CompletableFuture<T> onMain(Plugin plugin, Supplier<T> work) {
        return sh.aki.craftmcp.paper.Tasks.supply(plugin, work);
    }
}
