package sh.aki.craftmcp.common;

import java.io.ByteArrayInputStream;
import java.io.EOFException;
import java.io.IOException;
import java.io.InterruptedIOException;
import java.io.OutputStream;
import java.nio.file.DirectoryStream;
import java.nio.file.FileVisitResult;
import java.nio.file.Files;
import java.nio.file.NoSuchFileException;
import java.nio.file.Path;
import java.nio.file.SimpleFileVisitor;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.atomic.AtomicLong;
import java.util.zip.GZIPInputStream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/** Zips world folders into backups/worlds and keeps the newest few of each world. */
public final class WorldBackups {

    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");
    private static final List<String> SKIP = List.of("session.lock");
    /** Files up to this size are read before they are added, so one that cannot be read leaves nothing half in the zip. */
    private static final long WHOLE = 256L * 1024 * 1024;

    /** A saved world is still being written for a moment; start once no file changed for this long. */
    private static final long QUIET_MS = 1000;
    /** With players online there may always be something being written, so do not wait longer than this. */
    private static final long MAX_WAIT_MS = 10_000;

    private final Path dir;
    private final int keep;
    private java.util.function.Predicate<String> inUse = n -> false;

    public WorldBackups(Path dir, int keep) {
        this.dir = dir;
        this.keep = keep;
    }

    /** Backups (by file name) that the cleanup must leave, such as one a planned restore needs. */
    public void protect(java.util.function.Predicate<String> inUse) {
        this.inUse = inUse;
    }

    public Path dir() {
        return dir;
    }

    /** {@code unreadable}: files that could not be read and are not in the zip. */
    public record Made(Path zip, long bytes, int files, List<String> removed, List<String> unreadable) {
    }

    public static long size(Path folder) throws IOException {
        AtomicLong total = new AtomicLong();
        Files.walkFileTree(folder, new SimpleFileVisitor<>() {
            @Override
            public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) {
                total.addAndGet(attrs.size());
                return FileVisitResult.CONTINUE;
            }
        });
        return total.get();
    }

    // Old names with underscores are ambiguous. Never prune those from a new generation.
    static String archiveKey(String name) {
        if (name.matches("[a-z0-9.-]{1,150}") && !name.equals(".") && !name.equals("..")) return name;
        byte[] bytes = name.getBytes(java.nio.charset.StandardCharsets.UTF_8);
        if (bytes.length <= 100) return "~" + java.util.HexFormat.of().formatHex(bytes);
        return "~~" + java.util.UUID.nameUUIDFromBytes(bytes);
    }

    public static String originalName(String zip) {
        String key = zip.replaceFirst("-[0-9]{8}-[0-9]{6}[.]zip$", "");
        if (key.equals(zip) || key.contains("_") || key.startsWith("~~")) return "";
        if (!key.startsWith("~")) return key;
        try {
            String name = new String(java.util.HexFormat.of().parseHex(key.substring(1)), java.nio.charset.StandardCharsets.UTF_8);
            return archiveKey(name).equals(key) ? name : "";
        } catch (IllegalArgumentException invalid) {
            return "";
        }
    }

    /**
     * Zips one world folder; refuses when the disk might run out. A file that cannot be read is left out and reported,
     * and older backups then stay, as this one is not complete.
     */
    public synchronized Made backup(Path world, String name) throws IOException {
        Files.createDirectories(dir);
        long size = size(world);
        long free = Files.getFileStore(dir).getUsableSpace();
        if (free < size + 512L * 1024 * 1024) {
            throw new IOException(String.format(Locale.ROOT, "not enough disk space: the world is %s, %s is free",
                    human(size), human(free)));
        }
        waitUntilWritten(world);
        String safe = archiveKey(name);
        Path zip = dir.resolve(safe + "-" + STAMP.format(LocalDateTime.now()) + ".zip");
        if (Files.exists(zip)) throw new IOException("Backup already exists for this second. Try again shortly.");
        Path part = dir.resolve(zip.getFileName() + ".part");
        int[] files = {0};
        List<String> unreadable = new ArrayList<>();
        try (OutputStream out = Files.newOutputStream(part); ZipOutputStream z = new ZipOutputStream(out)) {
            z.setComment(name);
            Files.walkFileTree(world, new SimpleFileVisitor<>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) throws IOException {
                    if (SKIP.contains(file.getFileName().toString()) || attrs.isSymbolicLink()) {
                        return FileVisitResult.CONTINUE;
                    }
                    String rel = world.relativize(file).toString().replace('\\', '/');
                    byte[] whole = null;
                    if (attrs.size() <= WHOLE) {
                        try {
                            whole = readWhole(file);
                        } catch (NoSuchFileException e) {
                            return FileVisitResult.CONTINUE; // the server removed it meanwhile
                        } catch (IOException e) {
                            unreadable.add(rel);
                            return FileVisitResult.CONTINUE;
                        }
                    }
                    z.putNextEntry(new ZipEntry(safe + "/" + rel));
                    if (whole != null) {
                        z.write(whole);
                    } else {
                        Files.copy(file, z);
                    }
                    z.closeEntry();
                    files[0]++;
                    return FileVisitResult.CONTINUE;
                }

                @Override
                public FileVisitResult visitFileFailed(Path file, IOException e) {
                    if (!(e instanceof NoSuchFileException)) {
                        unreadable.add(world.relativize(file).toString().replace('\\', '/'));
                    }
                    return FileVisitResult.CONTINUE;
                }
            });
        } catch (IOException | RuntimeException e) {
            Files.deleteIfExists(part);
            throw e;
        }
        Files.move(part, zip);
        return new Made(zip, Files.size(zip), files[0], unreadable.isEmpty() ? prune(safe) : List.of(), List.copyOf(unreadable));
    }

    private static void waitUntilWritten(Path world) throws IOException {
        long end = System.nanoTime() + MAX_WAIT_MS * 1_000_000;
        while (System.currentTimeMillis() - lastChange(world) < QUIET_MS && System.nanoTime() < end) {
            pause(250);
        }
    }

    /** When a file of the world last changed. A time in the future (a wrong clock) does not count. */
    private static long lastChange(Path world) throws IOException {
        long now = System.currentTimeMillis();
        AtomicLong last = new AtomicLong();
        Files.walkFileTree(world, new SimpleFileVisitor<>() {
            @Override
            public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) {
                long t = attrs.lastModifiedTime().toMillis();
                if (t <= now) {
                    last.accumulateAndGet(t, Math::max);
                }
                return FileVisitResult.CONTINUE;
            }

            @Override
            public FileVisitResult visitFileFailed(Path file, IOException e) {
                return FileVisitResult.CONTINUE;
            }
        });
        return last.get();
    }

    /** The file's content; the server's .dat files are read again while they are only half written. */
    private static byte[] readWhole(Path file) throws IOException {
        byte[] bytes = Files.readAllBytes(file);
        for (int i = 0; i < 8 && file.toString().endsWith(".dat") && cutOff(bytes); i++) {
            pause(250);
            bytes = Files.readAllBytes(file);
        }
        return bytes;
    }

    /** Whether this is compressed data that ends too early. */
    private static boolean cutOff(byte[] bytes) {
        if (bytes.length == 0) {
            return true;
        }
        if (bytes[0] != 0x1f || (bytes.length > 1 && bytes[1] != (byte) 0x8b)) {
            return false;
        }
        try (GZIPInputStream in = new GZIPInputStream(new ByteArrayInputStream(bytes))) {
            in.transferTo(OutputStream.nullOutputStream());
            return false;
        } catch (EOFException e) {
            return true;
        } catch (IOException e) {
            return false; // broken in another way: waiting does not help
        }
    }

    private static void pause(long ms) throws IOException {
        try {
            Thread.sleep(ms);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new InterruptedIOException("the backup was stopped");
        }
    }

    private List<String> prune(String safe) throws IOException {
        List<Path> mine = list().stream().filter(p -> p.getFileName().toString().startsWith(safe + "-")
                && p.getFileName().toString().substring(safe.length() + 1).matches("\\d{8}-\\d{6}\\.zip")).toList();
        List<String> removed = new ArrayList<>();
        for (Path old : mine.subList(Math.min(keep, mine.size()), mine.size())) {
            if (inUse.test(old.getFileName().toString())) {
                continue;
            }
            Files.deleteIfExists(old);
            removed.add(old.getFileName().toString());
        }
        return removed;
    }

    /** All backups, newest first. */
    public List<Path> list() throws IOException {
        List<Path> all = new ArrayList<>();
        if (!Files.isDirectory(dir)) {
            return all;
        }
        try (DirectoryStream<Path> s = Files.newDirectoryStream(dir, "*.zip")) {
            s.forEach(all::add);
        }
        all.sort(Comparator.comparing((Path p) -> p.getFileName().toString().replaceAll(".*-(\\d{8}-\\d{6})\\.zip", "$1"))
                .reversed());
        return all;
    }

    public static String human(long bytes) {
        if (bytes >= 1L << 30) {
            return String.format(Locale.ROOT, "%.1f GB", bytes / (double) (1L << 30));
        }
        return String.format(Locale.ROOT, "%.1f MB", bytes / (double) (1L << 20));
    }
}
