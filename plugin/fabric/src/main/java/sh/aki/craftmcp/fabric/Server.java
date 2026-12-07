package sh.aki.craftmcp.fabric;

import net.minecraft.server.MinecraftServer;

import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.function.Supplier;

/** Runs work on the server thread, now or after a delay. */
public final class Server {

    private static final ScheduledExecutorService TIMER = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "CraftMCP timer");
        t.setDaemon(true);
        return t;
    });

    private final MinecraftServer server;

    public Server(MinecraftServer server) {
        this.server = server;
    }

    public MinecraftServer get() {
        return server;
    }

    public void run(Runnable task) {
        if (server.isSameThread()) {
            task.run();
        } else {
            server.execute(task);
        }
    }

    /** Always as a task of its own, never inside whatever runs now (a command run inside another waits for it). */
    public void queue(Runnable task) {
        // execute() on the server thread runs the task at once; from another thread it waits its turn.
        if (server.isSameThread()) {
            TIMER.execute(() -> server.execute(task));
        } else {
            server.execute(task);
        }
    }

    public void later(Runnable task, long millis) {
        TIMER.schedule(() -> server.execute(task), Math.max(1, millis), TimeUnit.MILLISECONDS);
    }

    public <T> CompletableFuture<T> supply(Supplier<T> work) {
        CompletableFuture<T> f = new CompletableFuture<>();
        run(() -> {
            try {
                f.complete(work.get());
            } catch (RuntimeException e) {
                f.completeExceptionally(e);
            }
        });
        return f;
    }
}
