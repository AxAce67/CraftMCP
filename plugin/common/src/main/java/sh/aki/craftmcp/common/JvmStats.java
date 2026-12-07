package sh.aki.craftmcp.common;

import java.lang.management.GarbageCollectorMXBean;
import java.lang.management.ManagementFactory;
import java.util.Locale;

/** The Java process: memory, garbage collection, CPU and threads, as the performance tools show them. */
public final class JvmStats {

    private JvmStats() {
    }

    public static String describe() {
        StringBuilder b = new StringBuilder();
        Runtime rt = Runtime.getRuntime();
        b.append(String.format(Locale.ROOT, "Memory: %d / %d MB used, %d MB max%n",
                (rt.totalMemory() - rt.freeMemory()) >> 20, rt.totalMemory() >> 20, rt.maxMemory() >> 20));
        long uptime = Math.max(1, ManagementFactory.getRuntimeMXBean().getUptime());
        b.append("Garbage collection since start:\n");
        for (GarbageCollectorMXBean gc : ManagementFactory.getGarbageCollectorMXBeans()) {
            if (gc.getCollectionCount() >= 0) {
                b.append(String.format(Locale.ROOT, "  %s: %d runs, %.1f s in total (%.2f%% of uptime)%n",
                        gc.getName(), gc.getCollectionCount(), gc.getCollectionTime() / 1000.0,
                        100.0 * gc.getCollectionTime() / uptime));
            }
        }
        if (ManagementFactory.getOperatingSystemMXBean() instanceof com.sun.management.OperatingSystemMXBean os) {
            b.append(String.format(Locale.ROOT, "CPU cores: %d, load: process %.0f%%, whole machine %.0f%%%n",
                    os.getAvailableProcessors(), 100 * Math.max(0, os.getProcessCpuLoad()), 100 * Math.max(0, os.getCpuLoad())));
        }
        b.append("Threads: ").append(ManagementFactory.getThreadMXBean().getThreadCount());
        return b.toString();
    }
}
