package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import org.bukkit.Bukkit;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Tool;

import java.util.concurrent.CompletableFuture;
import java.util.function.Supplier;

abstract class BaseTool implements Tool {

    private final String name;
    private final String description;
    private final JsonObject schema;
    private final Level level;

    BaseTool(String name, Level level, String description, JsonObject schema) {
        this.name = name;
        this.level = level;
        this.description = description;
        this.schema = schema;
    }

    @Override
    public String name() {
        return name;
    }

    @Override
    public String description() {
        return description;
    }

    @Override
    public JsonObject schema() {
        return schema.deepCopy();
    }

    @Override
    public Level level() {
        return level;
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

    /** Runs off the server thread, for file work. */
    static <T> CompletableFuture<T> offMain(Supplier<T> work) {
        return CompletableFuture.supplyAsync(work);
    }
}
