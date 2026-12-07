package sh.aki.craftmcp.paper;

import org.bukkit.Bukkit;
import org.bukkit.entity.Entity;
import org.bukkit.plugin.Plugin;

import java.util.concurrent.CompletableFuture;
import java.util.function.Supplier;

/**
 * Where work runs. Paper has one server thread; Folia has none, only regions, each player on its own. The global
 * region scheduler is the server thread on Paper and the global region on Folia, so it works on both.
 */
public final class Tasks {

    /** Whether this is Folia (or a fork of it). */
    public static final boolean FOLIA = has("io.papermc.paper.threadedregions.RegionizedServer");

    private Tasks() {
    }

    private static boolean has(String name) {
        try {
            Class.forName(name);
            return true;
        } catch (ClassNotFoundException e) {
            return false;
        }
    }

    /** Runs soon on the server thread (Paper) or the global region (Folia). */
    public static void global(Plugin plugin, Runnable task) {
        Bukkit.getGlobalRegionScheduler().execute(plugin, task);
    }

    public static void later(Plugin plugin, Runnable task, long ticks) {
        Bukkit.getGlobalRegionScheduler().runDelayed(plugin, t -> task.run(), Math.max(1, ticks));
    }

    /** Runs on the server thread or the global region and completes with the result. */
    public static <T> CompletableFuture<T> supply(Plugin plugin, Supplier<T> work) {
        CompletableFuture<T> f = new CompletableFuture<>();
        global(plugin, () -> complete(f, work));
        return f;
    }

    /**
     * Runs where an entity (a player) is ticked: the server thread on Paper, its region on Folia. Completes with
     * {@code gone} when the entity is removed (the player left) first.
     */
    public static <T> CompletableFuture<T> on(Plugin plugin, Entity entity, Supplier<T> work, Supplier<T> gone) {
        CompletableFuture<T> f = new CompletableFuture<>();
        if (entity.getScheduler().run(plugin, t -> complete(f, work), () -> complete(f, gone)) == null) {
            complete(f, gone);
        }
        return f;
    }

    private static <T> void complete(CompletableFuture<T> f, Supplier<T> work) {
        try {
            f.complete(work.get());
        } catch (RuntimeException e) {
            f.completeExceptionally(e);
        }
    }
}
