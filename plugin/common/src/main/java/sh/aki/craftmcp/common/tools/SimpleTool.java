package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Tool;

import java.util.concurrent.CompletableFuture;
import java.util.function.Supplier;

/** A tool with a fixed name, level, description and argument schema. */
public abstract class SimpleTool implements Tool {

    private final String name;
    private final String description;
    private final JsonObject schema;
    private final Level level;

    protected SimpleTool(String name, Level level, String description, JsonObject schema) {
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

    /** Runs off the server thread, for file work. */
    protected static <T> CompletableFuture<T> offMain(Supplier<T> work) {
        return CompletableFuture.supplyAsync(work);
    }
}
