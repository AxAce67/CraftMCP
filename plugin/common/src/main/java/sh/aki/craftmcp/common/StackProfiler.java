package sh.aki.craftmcp.common;

import java.lang.management.ManagementFactory;
import java.lang.management.ThreadInfo;
import java.lang.management.ThreadMXBean;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.function.Function;

/**
 * Samples the stack of one thread (the server thread) every few milliseconds and tells where its time goes: how busy
 * it is, which plugins take how much, what the server itself is doing and the hottest methods. Like a small spark.
 */
public final class StackProfiler {

    /** What the server is doing, recognised by method names on the stack (Mojang names, as Paper uses). */
    private static final List<String[]> CATEGORIES = List.of(
            new String[]{"Block entities (hoppers, furnaces, ...)", "tickBlockEntities"},
            new String[]{"Entities (mobs, items, ...)", "tickNonPassenger", "tickPassenger", "EntityTickList"},
            new String[]{"World generation", "ChunkGenerator", "NoiseBasedChunkGenerator", "WorldGenRegion"},
            new String[]{"Chunk loading and sending", "ChunkMap", "ChunkHolder", "ChunkTaskScheduler", "moonrise"},
            new String[]{"Random ticks and mob spawning", "tickChunk", "NaturalSpawner", "randomTick"},
            new String[]{"Redstone and scheduled block updates", "tickBlock", "LevelTicks", "Redstone", "neighborChanged"},
            new String[]{"Pathfinding", "PathFinder", "PathNavigation"},
            new String[]{"Saving", "saveAll", "saveEverything", "RegionFile"},
            new String[]{"Network and players", "ServerConnectionListener", "ServerGamePacketListenerImpl", "Connection.tick"},
            new String[]{"Plugin tasks (scheduler)", "CraftScheduler.mainThreadHeartbeat"},
            new String[]{"Events (listeners)", "callEvent", "EventExecutor"});

    /** Frames that only wait for the next tick. */
    private static final List<String> IDLE = List.of("waitUntilNextTick", "managedBlock", "LockSupport.park",
            "Thread.sleep", "Object.wait", "Unsafe.park", "Thread.onSpinWait", "waitForTasks");

    private static final List<String> NOT_INTERESTING = List.of("java.", "jdk.", "sun.", "com.google.", "it.unimi.",
            "org.slf4j.", "org.apache.");

    private StackProfiler() {
    }

    /**
     * Samples {@code thread} for {@code millis} ms.
     *
     * @param owner the plugin a class belongs to, or null for the server itself
     */
    public static String profile(Thread thread, long millis, int intervalMs, Function<String, String> owner)
            throws InterruptedException {
        return profile(() -> List.of(thread), millis, intervalMs, owner);
    }

    /**
     * Samples the threads that tick the server, looked up again every second (Folia has several, one per busy
     * region at a time); each thread's stack counts as a sample.
     */
    public static String profile(java.util.function.Supplier<List<Thread>> threads, long millis, int intervalMs,
                                 Function<String, String> owner) throws InterruptedException {
        ThreadMXBean mx = ManagementFactory.getThreadMXBean();
        long[] ids = new long[0];
        long lookedUp = 0;
        int most = 0;
        int samples = 0;
        int busy = 0;
        Map<String, Integer> byOwner = new HashMap<>();
        Map<String, Integer> byCategory = new HashMap<>();
        Map<String, Integer> hot = new HashMap<>();
        Map<String, Map<String, Integer>> pluginMethods = new HashMap<>();
        long end = System.nanoTime() + millis * 1_000_000L;
        while (System.nanoTime() < end) {
            if (System.nanoTime() - lookedUp > 1_000_000_000L) {
                ids = threads.get().stream().filter(Thread::isAlive).mapToLong(Thread::threadId).toArray();
                most = Math.max(most, ids.length);
                lookedUp = System.nanoTime();
            }
            if (ids.length == 0) {
                return "The server thread is gone.";
            }
            for (ThreadInfo info : mx.getThreadInfo(ids, Integer.MAX_VALUE)) {
            if (info == null) {
                continue;
            }
            StackTraceElement[] stack = info.getStackTrace();
            samples++;
            if (stack.length > 0 && !isIdle(stack)) {
                busy++;
                String plugin = null;
                String pluginFrame = null;
                for (StackTraceElement f : stack) { // innermost first
                    plugin = owner.apply(f.getClassName());
                    if (plugin != null) {
                        pluginFrame = method(f);
                        break;
                    }
                }
                byOwner.merge(plugin == null ? "(the server itself)" : plugin, 1, Integer::sum);
                if (plugin != null) {
                    pluginMethods.computeIfAbsent(plugin, k -> new HashMap<>()).merge(pluginFrame, 1, Integer::sum);
                }
                String category = category(stack);
                byCategory.merge(category, 1, Integer::sum);
                for (StackTraceElement f : stack) {
                    if (interesting(f.getClassName())) {
                        hot.merge(method(f), 1, Integer::sum);
                        break;
                    }
                }
            }
            }
            Thread.sleep(intervalMs);
        }
        return report(millis, most, samples, busy, byOwner, byCategory, hot, pluginMethods);
    }

    private static boolean isIdle(StackTraceElement[] stack) {
        for (int i = 0; i < Math.min(8, stack.length); i++) {
            String m = method(stack[i]);
            for (String idle : IDLE) {
                if (m.contains(idle)) {
                    return true;
                }
            }
        }
        return false;
    }

    private static String category(StackTraceElement[] stack) {
        // the innermost matching frame wins: a hopper inside an entity tick is a block entity
        for (StackTraceElement f : stack) {
            String m = method(f);
            for (String[] c : CATEGORIES) {
                for (int i = 1; i < c.length; i++) {
                    if (m.contains(c[i])) {
                        return c[0];
                    }
                }
            }
        }
        return "Other";
    }

    private static boolean interesting(String className) {
        for (String p : NOT_INTERESTING) {
            if (className.startsWith(p)) {
                return false;
            }
        }
        return true;
    }

    private static String method(StackTraceElement f) {
        String c = f.getClassName();
        return c.substring(c.lastIndexOf('.') + 1) + "." + f.getMethodName();
    }

    private static String report(long millis, int threads, int samples, int busy, Map<String, Integer> byOwner,
                                 Map<String, Integer> byCategory, Map<String, Integer> hot,
                                 Map<String, Map<String, Integer>> pluginMethods) {
        StringBuilder s = new StringBuilder();
        s.append(threads <= 1
                ? String.format(Locale.ROOT, "Sampled the server thread for %d s (%d samples).%n", millis / 1000, samples)
                : String.format(Locale.ROOT, "Sampled the %d threads that tick the regions for %d s (%d samples;"
                + " busy time is the average over them).%n", threads, millis / 1000, samples));
        if (samples == 0) {
            return s.toString().strip();
        }
        s.append(String.format(Locale.ROOT, "Busy %.0f%% of the time (the rest it waited for the next tick; near 100%%"
                + " means the server cannot keep up).%n", 100.0 * busy / samples));
        if (busy == 0) {
            return s.toString().strip();
        }
        s.append("\nBusy time by plugin (a plugin is counted when its code is on the stack):\n");
        top(byOwner, 15).forEach(e -> {
            s.append(String.format(Locale.ROOT, "  %5.1f%%  %s%n", 100.0 * e.getValue() / busy, e.getKey()));
            Map<String, Integer> methods = pluginMethods.get(e.getKey());
            if (methods != null) {
                top(methods, 3).forEach(m -> s.append(String.format(Locale.ROOT, "           %5.1f%%  %s%n",
                        100.0 * m.getValue() / busy, m.getKey())));
            }
        });
        s.append("\nBusy time by what the server is doing:\n");
        top(byCategory, 12).forEach(e -> s.append(String.format(Locale.ROOT, "  %5.1f%%  %s%n",
                100.0 * e.getValue() / busy, e.getKey())));
        s.append("\nHottest methods (where the thread was when sampled):\n");
        top(hot, 15).forEach(e -> s.append(String.format(Locale.ROOT, "  %5.1f%%  %s%n",
                100.0 * e.getValue() / busy, e.getKey())));
        return s.toString().strip();
    }

    private static List<Map.Entry<String, Integer>> top(Map<String, Integer> counts, int n) {
        List<Map.Entry<String, Integer>> list = new ArrayList<>(counts.entrySet());
        list.sort(Map.Entry.<String, Integer>comparingByValue().reversed().thenComparing(Map.Entry.comparingByKey()));
        return list.subList(0, Math.min(n, list.size()));
    }

    /** Maps class names to plugins by the package of each plugin's main class (longest match wins). */
    public static Function<String, String> byPackage(Map<String, String> mainClassToPlugin) {
        Map<String, String> prefixes = new LinkedHashMap<>();
        mainClassToPlugin.forEach((main, plugin) -> {
            String[] parts = main.split("\\.");
            int keep = Math.min(3, parts.length - 1); // the package, at most three parts deep
            if (keep >= 2) {
                prefixes.put(String.join(".", java.util.Arrays.copyOf(parts, keep)) + ".", plugin);
            }
        });
        List<Map.Entry<String, String>> sorted = new ArrayList<>(prefixes.entrySet());
        sorted.sort(Comparator.comparingInt((Map.Entry<String, String> e) -> e.getKey().length()).reversed());
        return className -> {
            for (Map.Entry<String, String> e : sorted) {
                if (className.startsWith(e.getKey())) {
                    return e.getValue();
                }
            }
            return null;
        };
    }
}
