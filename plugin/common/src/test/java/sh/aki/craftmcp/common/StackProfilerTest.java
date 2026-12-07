package sh.aki.craftmcp.common;

import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.function.Function;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

class StackProfilerTest {

    static volatile long sink;

    /** Stands in for a plugin that burns CPU on the server thread. */
    static final class SlowPlugin {
        static void work() {
            long end = System.nanoTime() + 1_500_000_000L;
            while (System.nanoTime() < end) {
                sink += Long.numberOfTrailingZeros(sink + System.nanoTime());
            }
        }
    }

    @Test
    void mapsClassesToPluginsByPackage() {
        Function<String, String> owner = StackProfiler.byPackage(Map.of(
                "com.sk89q.worldedit.bukkit.WorldEditPlugin", "WorldEdit",
                "com.sk89q.worldguard.bukkit.WorldGuardPlugin", "WorldGuard",
                "Main", "NoPackage"));
        assertEquals("WorldEdit", owner.apply("com.sk89q.worldedit.function.Operation"));
        assertEquals("WorldGuard", owner.apply("com.sk89q.worldguard.Region"));
        assertNull(owner.apply("net.minecraft.server.MinecraftServer"));
    }

    @Test
    void findsTheBusyPlugin() throws Exception {
        Thread worker = new Thread(SlowPlugin::work);
        worker.start();
        String report = StackProfiler.profile(worker, 1000, 5, c -> c.contains("StackProfilerTest") ? "Slow" : null);
        worker.join();
        assertTrue(report.contains("Busy"), report);
        assertTrue(report.matches("(?s).*\\d+\\.\\d%  Slow\\n.*SlowPlugin\\.work.*"), report);
    }
}
