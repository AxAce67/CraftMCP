package sh.aki.craftmcp.common;

import java.io.IOException;
import java.io.OutputStream;
import java.nio.file.DirectoryStream;
import java.nio.file.FileVisitResult;
import java.nio.file.Files;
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
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/** Zips world folders into backups/worlds and keeps the newest few of each world. */
public final class WorldBackups {

    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");
    private static final List<String> SKIP = List.of("session.lock");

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

    public record Made(Path zip, long bytes, int files, List<String> removed) {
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

    /** Zips one world folder; refuses when the disk might run out. */
    public Made backup(Path world, String name) throws IOException {
        Files.createDirectories(dir);
        long size = size(world);
        long free = Files.getFileStore(dir).getUsableSpace();
        if (free < size + 512L * 1024 * 1024) {
            throw new IOException(String.format(Locale.ROOT, "not enough disk space: the world is %s, %s is free",
                    human(size), human(free)));
        }
        String safe = name.replaceAll("[^A-Za-z0-9._-]", "_");
        Path zip = dir.resolve(safe + "-" + STAMP.format(LocalDateTime.now()) + ".zip");
        Path part = dir.resolve(zip.getFileName() + ".part");
        int[] files = {0};
        try (OutputStream out = Files.newOutputStream(part); ZipOutputStream z = new ZipOutputStream(out)) {
            Files.walkFileTree(world, new SimpleFileVisitor<>() {
                @Override
                public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) throws IOException {
                    if (SKIP.contains(file.getFileName().toString()) || attrs.isSymbolicLink()) {
                        return FileVisitResult.CONTINUE;
                    }
                    String entry = safe + "/" + world.relativize(file).toString().replace('\\', '/');
                    z.putNextEntry(new ZipEntry(entry));
                    try {
                        Files.copy(file, z);
                    } catch (IOException e) {
                        // a region file being written; the next backup will have it
                    }
                    z.closeEntry();
                    files[0]++;
                    return FileVisitResult.CONTINUE;
                }
            });
        } catch (IOException | RuntimeException e) {
            Files.deleteIfExists(part);
            throw e;
        }
        Files.move(part, zip);
        return new Made(zip, Files.size(zip), files[0], prune(safe));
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
