package sh.aki.craftmcp.common.tools;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.stream.Stream;

/**
 * Copies of files before they are changed: backups/&lt;time&gt;/&lt;relative path&gt;. The oldest are removed
 * beyond the configured number.
 */
public final class Backups {

    private static final DateTimeFormatter ID = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss-SSS");

    public record Entry(String id, String path, long size) {
    }

    private final Path dir;
    private final Path root;
    private final int keep;

    public Backups(Path dir, Path root, int keep) {
        this.dir = dir;
        this.root = root.toAbsolutePath().normalize();
        this.keep = keep;
    }

    /** Backs up {@code file} if it exists. Returns the backup id, or empty when there was nothing to back up. */
    public synchronized Optional<String> save(Path file) throws IOException {
        if (!Files.isRegularFile(file)) {
            return Optional.empty();
        }
        String id = LocalDateTime.now().format(ID);
        Path target = dir.resolve(id).resolve(root.relativize(file.toAbsolutePath().normalize()));
        Files.createDirectories(target.getParent());
        Files.copy(file, target, StandardCopyOption.COPY_ATTRIBUTES);
        prune();
        return Optional.of(id);
    }

    /** Newest first. */
    public List<Entry> list(String pathFilter) throws IOException {
        List<Entry> entries = new ArrayList<>();
        if (!Files.isDirectory(dir)) {
            return entries;
        }
        try (Stream<Path> ids = Files.list(dir)) {
            for (Path idDir : ids.filter(Files::isDirectory).sorted(Comparator.reverseOrder()).toList()) {
                try (Stream<Path> files = Files.walk(idDir)) {
                    for (Path f : files.filter(Files::isRegularFile).toList()) {
                        String rel = idDir.relativize(f).toString().replace('\\', '/');
                        if (pathFilter == null || pathFilter.isBlank() || rel.contains(pathFilter)) {
                            entries.add(new Entry(idDir.getFileName().toString(), rel, Files.size(f)));
                        }
                    }
                }
            }
        }
        return entries;
    }

    /** The stored copy of {@code relative} in backup {@code id}, if there is one. */
    public Optional<Path> find(String id, String relative) {
        if (id == null || !id.matches("[0-9]{8}-[0-9]{6}-[0-9]{3}")) {
            return Optional.empty();
        }
        Path idDir = dir.resolve(id).normalize();
        Path f = idDir.resolve(relative).normalize();
        return f.startsWith(idDir) && Files.isRegularFile(f) ? Optional.of(f) : Optional.empty();
    }

    private void prune() throws IOException {
        List<Path> ids;
        try (Stream<Path> s = Files.list(dir)) {
            ids = s.filter(Files::isDirectory).sorted().toList();
        }
        for (int i = 0; i < ids.size() - keep; i++) {
            try (Stream<Path> walk = Files.walk(ids.get(i))) {
                for (Path p : walk.sorted(Comparator.reverseOrder()).toList()) {
                    Files.deleteIfExists(p);
                }
            }
        }
    }
}
