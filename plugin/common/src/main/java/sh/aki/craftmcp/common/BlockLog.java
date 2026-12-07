package sh.aki.craftmcp.common;

import java.io.BufferedWriter;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.logging.Logger;
import java.util.stream.Stream;

/**
 * CraftMCP's own record of who broke, placed or used which blocks, for servers without CoreProtect. One file per
 * day (UTC) of tab-separated lines; written by a thread of its own so the server never waits for the disk, and
 * files older than the days to keep are deleted.
 */
public final class BlockLog {

    public enum Action {
        BREAK("broke"), PLACE("placed"), USE("used");

        public final String verb;

        Action(String verb) {
            this.verb = verb;
        }
    }

    /** One record. Coordinates are block coordinates. */
    public record Entry(long time, String player, Action action, String block, String world, int x, int y, int z) {
    }

    /** What to look for; null or 0 for anything. */
    public record Query(String player, String world, Integer x, Integer y, Integer z, int radius, long since,
                        List<Action> actions) {
        boolean matches(Entry e) {
            if (e.time() < since || !actions.contains(e.action())) {
                return false;
            }
            if (player != null && !player.equalsIgnoreCase(e.player())) {
                return false;
            }
            if (x != null) {
                return e.world().equals(world) && Math.abs(e.x() - x) <= radius && Math.abs(e.y() - y) <= radius
                        && Math.abs(e.z() - z) <= radius;
            }
            return true;
        }
    }

    private static final Entry STOP = new Entry(0, "", Action.USE, "", "", 0, 0, 0);

    private final Path dir;
    private final int keepDays;
    private final Logger log;
    private final BlockingQueue<Entry> queue = new LinkedBlockingQueue<>(100_000);
    private final Thread writer;
    private volatile boolean dropped;

    public BlockLog(Path dir, int keepDays, Logger log) {
        this.dir = dir;
        this.keepDays = Math.max(1, keepDays);
        this.log = log;
        this.writer = new Thread(this::write, "CraftMCP block log");
        writer.setDaemon(true);
        writer.start();
    }

    public int keepDays() {
        return keepDays;
    }

    /** From any thread; never waits. Names may not contain tabs or line breaks; they are replaced. */
    public void record(String player, Action action, String block, String world, int x, int y, int z) {
        if (!queue.offer(new Entry(System.currentTimeMillis(), clean(player), action, clean(block), clean(world), x, y, z))
                && !dropped) {
            dropped = true;
            log.warning("The block log cannot keep up; some actions were not recorded.");
        }
    }

    /** Writes what is waiting and stops the writer. */
    public void close() {
        queue.offer(STOP);
        try {
            writer.join(5000);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        }
    }

    /** The newest records first, at most limit of them; total is how many matched. */
    public record Result(List<Entry> entries, int total) {
    }

    public Result find(Query q, int limit) throws IOException {
        List<Entry> found = new ArrayList<>();
        LocalDate first = Instant.ofEpochMilli(q.since()).atZone(ZoneOffset.UTC).toLocalDate();
        for (Path f : files()) {
            LocalDate day = day(f);
            if (day == null || day.isBefore(first)) {
                continue;
            }
            try (Stream<String> lines = Files.lines(f, StandardCharsets.UTF_8)) {
                lines.map(BlockLog::parse).filter(e -> e != null && q.matches(e)).forEach(found::add);
            }
        }
        // newest first; of the same millisecond, the line written later
        java.util.Collections.reverse(found);
        found.sort(Comparator.comparingLong(Entry::time).reversed());
        return new Result(found.subList(0, Math.min(limit, found.size())), found.size());
    }

    private void write() {
        BufferedWriter out = null;
        LocalDate open = null;
        long lastCleanup = 0;
        try {
            while (true) {
                Entry e = queue.poll(1, TimeUnit.SECONDS);
                if (e == STOP) {
                    break;
                }
                if (e == null) {
                    try {
                        if (out != null) {
                            out.flush();
                        }
                    } catch (IOException ex) {
                        log.warning("Could not write the block log: " + ex.getMessage());
                        out = null;
                        open = null;
                    }
                    continue;
                }
                LocalDate day = Instant.ofEpochMilli(e.time()).atZone(ZoneOffset.UTC).toLocalDate();
                try {
                    if (!day.equals(open)) {
                        if (out != null) {
                            out.close();
                        }
                        Files.createDirectories(dir);
                        out = Files.newBufferedWriter(dir.resolve(day + ".tsv"), StandardCharsets.UTF_8,
                                StandardOpenOption.CREATE, StandardOpenOption.APPEND);
                        open = day;
                    }
                    out.write(e.time() + "\t" + e.player() + "\t" + e.action().name().toLowerCase(Locale.ROOT) + "\t"
                            + e.block() + "\t" + e.world() + "\t" + e.x() + "\t" + e.y() + "\t" + e.z() + "\n");
                    if (e.time() - lastCleanup > 3_600_000L) {
                        lastCleanup = e.time();
                        cleanup(day);
                    }
                } catch (IOException ex) {
                    log.warning("Could not write the block log: " + ex.getMessage());
                    out = null;
                    open = null;
                }
            }
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        } finally {
            try {
                if (out != null) {
                    out.close();
                }
            } catch (IOException ignored) {
                // nothing more to do
            }
        }
    }

    private void cleanup(LocalDate today) throws IOException {
        LocalDate oldest = today.minusDays(keepDays);
        for (Path f : files()) {
            LocalDate d = day(f);
            if (d != null && d.isBefore(oldest)) {
                Files.deleteIfExists(f);
            }
        }
    }

    private List<Path> files() throws IOException {
        if (!Files.isDirectory(dir)) {
            return List.of();
        }
        try (Stream<Path> s = Files.list(dir)) {
            return s.filter(f -> f.getFileName().toString().endsWith(".tsv")).sorted().toList();
        }
    }

    private static LocalDate day(Path f) {
        try {
            return LocalDate.parse(f.getFileName().toString().replace(".tsv", ""));
        } catch (RuntimeException e) {
            return null;
        }
    }

    static Entry parse(String line) {
        String[] p = line.split("\t");
        if (p.length != 8) {
            return null;
        }
        try {
            return new Entry(Long.parseLong(p[0]), p[1], Action.valueOf(p[2].toUpperCase(Locale.ROOT)), p[3], p[4],
                    Integer.parseInt(p[5]), Integer.parseInt(p[6]), Integer.parseInt(p[7]));
        } catch (RuntimeException e) {
            return null;
        }
    }

    private static String clean(String s) {
        return s == null ? "?" : s.replaceAll("[\\t\\r\\n]", " ").strip();
    }
}
