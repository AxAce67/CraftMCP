package sh.aki.craftmcp.common;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonParseException;
import com.google.gson.reflect.TypeToken;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.DirectoryStream;
import java.nio.file.FileVisitResult;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.SimpleFileVisitor;
import java.nio.file.StandardCopyOption;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.Enumeration;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Stream;
import java.util.zip.ZipEntry;
import java.util.zip.ZipFile;

/**
 * Puts a world back from one of the zips in backups/worlds. A world can't be swapped while the server uses it, so a
 * restore is planned while the server runs and done at the next start, before the worlds load. The world as it was
 * is kept in backups/worlds/replaced (the newest one per world), so a restore can itself be undone by hand.
 * <p>
 * With an area, only the region files (512 x 512 blocks each) that cover it are put back: blocks, entities and
 * points of interest. Everything else stays as it is.
 */
public final class WorldRestore {

    private static final DateTimeFormatter STAMP = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss");
    private static final int MAX_REGIONS = 64;
    private static final Gson GSON = new GsonBuilder().setPrettyPrinting().create();

    /**
     * Blocks from (x1, z1) to (x2, z2), both corners included.
     *
     * @param within only region files below this folder of the world (e.g. one dimension's folder), "." for the
     *               world folder's own region files only, or null for any
     * @param label  what to call that folder, e.g. "minecraft:the_nether"
     */
    public record Area(int x1, int z1, int x2, int z2, String within, String label) {
        public Area(int x1, int z1, int x2, int z2) {
            this(x1, z1, x2, z2, null, null);
        }

        public Area {
            if (within != null) {
                within = within.replace('\\', '/').replaceAll("^/+|/+$", "");
                if (within.isEmpty() || within.contains("..")) {
                    within = null;
                }
            }
            if (x1 > x2) {
                int t = x1;
                x1 = x2;
                x2 = t;
            }
            if (z1 > z2) {
                int t = z1;
                z1 = z2;
                z2 = t;
            }
        }

        /** The region files covering it, as "X.Z". */
        public Set<String> regions() {
            Set<String> out = new HashSet<>();
            for (int rx = Math.floorDiv(x1, 512); rx <= Math.floorDiv(x2, 512); rx++) {
                for (int rz = Math.floorDiv(z1, 512); rz <= Math.floorDiv(z2, 512); rz++) {
                    out.add(rx + "." + rz);
                }
            }
            return out;
        }

        /** Whether a path in the world folder is one of the region files of this area. */
        boolean covers(String rel) {
            String inside = rel;
            if (".".equals(within)) {
                if (rel.indexOf('/') != rel.lastIndexOf('/')) {
                    return false;
                }
            } else if (within != null) {
                if (!rel.startsWith(within + "/")) {
                    return false;
                }
                inside = rel.substring(within.length() + 1);
            }
            return WorldArchive.inArea(inside, regions());
        }

        @Override
        public String toString() {
            return x1 + " " + z1 + " to " + x2 + " " + z2 + (label == null ? "" : " in " + label);
        }
    }

    /**
     * A restore waiting for the next start.
     *
     * @param zip    the backup's file name in backups/worlds
     * @param world  the world's name
     * @param folder the world's folder, relative to the server folder
     * @param area   only this area, or null for the whole world
     */
    public record Plan(String zip, String world, String folder, Area area, String by, String at) {
        public String describe() {
            return world + " from " + zip + (area == null ? "" : ", only " + area + " (" + area.regions().size()
                    + " region files)") + ", asked by " + by + " at " + at;
        }
    }

    @FunctionalInterface
    interface Move {
        void run(Path from, Path to) throws IOException;
    }

    private final Move move;
    private final Path root;
    private final Path backups;
    private final Path planFile;
    private final Path resultFile;

    /**
     * @param root    the server folder
     * @param backups backups/worlds
     * @param data    the plugin's data folder, where the plan and the last result are kept
     */
    public WorldRestore(Path root, Path backups, Path data) {
        this(root, backups, data, Files::move);
    }

    WorldRestore(Path root, Path backups, Path data, Move move) {
        this.move = move;
        this.root = root.toAbsolutePath().normalize();
        this.backups = backups.toAbsolutePath().normalize();
        this.planFile = data.resolve("world-restore.json");
        this.resultFile = data.resolve("world-restore-result.txt");
    }

    public Path replacedDir() {
        return backups.resolve("replaced");
    }

    /** Checks a plan and saves it; a plan for the same world is replaced. Returns what will happen. */
    public synchronized String plan(String zipName, String world, Path folder, Area area, String by) throws IOException {
        Path zip = backupFile(zipName);
        Path dir = folder.toAbsolutePath().normalize();
        if (!dir.startsWith(root) || dir.equals(root)) {
            throw new IOException("the world folder is not inside the server folder");
        }
        long bytes;
        int regions = 0;
        try (ZipFile z = new ZipFile(zip.toFile())) {
            String prefix = WorldArchive.prefix(z);
            bytes = 0;
            Set<String> wanted = area == null ? null : area.regions();
            if (wanted != null && wanted.size() > MAX_REGIONS) {
                throw new IOException("the area is too large: " + wanted.size() + " region files, at most "
                        + MAX_REGIONS + ". Restore the whole world instead");
            }
            for (Enumeration<? extends ZipEntry> e = z.entries(); e.hasMoreElements(); ) {
                ZipEntry entry = e.nextElement();
                String rel = entry.getName().substring(prefix.length());
                if (wanted == null) {
                    bytes += Math.max(0, entry.getSize());
                } else if (area.covers(rel)) {
                    bytes += Math.max(0, entry.getSize());
                    regions++;
                }
            }
        }
        long free = Files.getFileStore(Files.isDirectory(backups) ? backups : root).getUsableSpace();
        if (free < bytes + 256L * 1024 * 1024) {
            throw new IOException("not enough disk space: the restore needs " + WorldBackups.human(bytes) + ", "
                    + WorldBackups.human(free) + " is free");
        }
        Plan p = new Plan(zip.getFileName().toString(), world, root.relativize(dir).toString().replace('\\', '/'), area,
                by, LocalDateTime.now().withNano(0).toString().replace('T', ' '));
        List<Plan> all = new ArrayList<>(pending());
        all.removeIf(x -> x.folder().equals(p.folder()));
        all.add(p);
        save(all);
        return p.describe() + (area == null ? " (" + WorldBackups.human(bytes) + ")"
                : (regions == 0 ? ". The backup has nothing in that area yet, so the area becomes ungenerated again" : ""));
    }

    public synchronized List<Plan> pending() throws IOException {
        if (!Files.exists(planFile)) {
            return List.of();
        }
        try {
            List<Plan> list = GSON.fromJson(Files.readString(planFile), new TypeToken<List<Plan>>() { }.getType());
            return list == null ? List.of() : List.copyOf(list);
        } catch (JsonParseException e) {
            throw new IOException("world-restore.json is broken: " + e.getMessage());
        }
    }

    /** Cancels the plan for one world, or all of them when world is empty. Returns what was cancelled. */
    public synchronized List<Plan> cancel(String world) throws IOException {
        List<Plan> all = new ArrayList<>(pending());
        List<Plan> gone = all.stream().filter(p -> world.isEmpty() || p.world().equalsIgnoreCase(world)).toList();
        all.removeAll(gone);
        save(all);
        return gone;
    }

    /** What the last start did with the plans, or empty. */
    public String lastResult() throws IOException {
        return Files.exists(resultFile) ? Files.readString(resultFile).strip() : "";
    }

    /** Carries out the plans; call it before the worlds load. Returns one line per plan. */
    public synchronized List<String> apply() {
        Path active = planFile.resolveSibling("world-restore-active.json");
        List<String> lines = new ArrayList<>();
        try {
            if (Files.exists(active)) {
                return List.of(interrupted(active));
            }
            List<Plan> plans = pending();
            if (plans.isEmpty()) return List.of();
            for (int i = 0; i < plans.size(); i++) {
                Plan p = plans.get(i);
                String prefix = slotPrefix(p);
                Path kept = replacedDir().resolve(prefix + STAMP.format(LocalDateTime.now()) + "-" + UUID.randomUUID());
                Files.createDirectories(replacedDir());
                // Claim the plan before touching the world. An interrupted claim must never replay automatically.
                Files.writeString(active, GSON.toJson(new RestoreIntent(p, kept.toString())),
                        java.nio.file.StandardOpenOption.CREATE_NEW);
                save(plans.subList(i + 1, plans.size()));
                try {
                    lines.add("Restored " + (p.area() == null ? restoreWhole(p, kept) : restoreArea(p, kept)));
                    if (Files.isDirectory(kept)) prune(prefix, kept, lines);
                } catch (IOException | RuntimeException e) {
                    lines.add("Could not restore " + p.world() + " from " + p.zip() + ": " + e.getMessage()
                            + (e instanceof HalfDone ? " Check " + active : ". The world was left as it was."));
                    if (e instanceof HalfDone) break;
                }
                Files.delete(active);
            }
            Files.createDirectories(resultFile.getParent());
            Files.writeString(resultFile, LocalDateTime.now().withNano(0).toString().replace('T', ' ') + "\n"
                    + String.join("\n", lines) + "\n", StandardCharsets.UTF_8);
        } catch (IOException e) {
            lines.add("Could not update the restore journal: " + e.getMessage());
        }
        return lines;
    }

    private String restoreWhole(Plan p, Path kept) throws IOException {
        Path zip = backupFile(p.zip());
        Path dir = worldDir(p);
        Path temp = dir.resolveSibling(dir.getFileName() + ".restoring");
        deleteTree(temp);
        int files = 0;
        try (ZipFile z = new ZipFile(zip.toFile())) {
            String prefix = WorldArchive.prefix(z);
            for (Enumeration<? extends ZipEntry> e = z.entries(); e.hasMoreElements(); ) {
                ZipEntry entry = e.nextElement();
                if (entry.isDirectory()) {
                    continue;
                }
                WorldArchive.extract(z, entry, temp, entry.getName().substring(prefix.length()));
                files++;
            }
        } catch (IOException | RuntimeException e) {
            deleteTree(temp);
            throw e;
        }
        boolean existed = Files.exists(dir);
        if (existed) {
            move.run(dir, kept);
        }
        try {
            move.run(temp, dir);
        } catch (IOException | RuntimeException e) {
            if (existed) {
                try {
                    move.run(kept, dir);
                } catch (IOException | RuntimeException rollback) {
                    e.addSuppressed(rollback);
                    throw new HalfDone("Rollback failed. Restore " + kept + " to " + dir + " before loading it.", e);
                }
            }
            deleteTree(temp);
            throw e;
        }
        return p.world() + " from " + p.zip() + " (" + files + " files)"
                + (!existed ? "" : "; the world as it was is in " + root.relativize(kept).toString().replace('\\', '/'));
    }

    /** A restore failed, and so did putting back what it had already changed. */
    private static final class HalfDone extends IOException {
        private static final long serialVersionUID = 1L;

        HalfDone(String message, Throwable cause) {
            super(message, cause);
        }
    }

    private String restoreArea(Plan p, Path kept) throws IOException {
        Path dir = worldDir(p);
        Files.createDirectory(kept);
        List<String> touched = new ArrayList<>();
        try {
            return restoreArea(p, dir, kept, touched);
        } catch (IOException | RuntimeException e) {
            for (String rel : touched) {
                try {
                    if (Files.exists(kept.resolve(rel))) {
                        Files.copy(kept.resolve(rel), dir.resolve(rel), StandardCopyOption.REPLACE_EXISTING);
                    } else if (Files.isRegularFile(dir.resolve(rel))) {
                        Files.delete(dir.resolve(rel));
                    }
                } catch (IOException again) {
                    e.addSuppressed(again);
                    throw new HalfDone(e.getMessage() + ". Part of the area was already replaced and could not be put back ("
                            + again.getMessage() + "); the files as they were are in "
                            + root.relativize(kept).toString().replace('\\', '/'), e);
                }
            }
            throw e;
        }
    }

    /** {@code touched} gets every file that is about to change, once its old version is kept. */
    private String restoreArea(Plan p, Path dir, Path kept, List<String> touched) throws IOException {
        Path zip = backupFile(p.zip());
        Set<String> fromBackup = new HashSet<>();
        int put = 0;
        int removed = 0;
        try (ZipFile z = new ZipFile(zip.toFile())) {
            String prefix = WorldArchive.prefix(z);
            for (Enumeration<? extends ZipEntry> e = z.entries(); e.hasMoreElements(); ) {
                ZipEntry entry = e.nextElement();
                String rel = entry.getName().substring(prefix.length());
                if (entry.isDirectory() || !p.area().covers(rel)) {
                    continue;
                }
                fromBackup.add(rel);
                keep(dir, kept, rel);
                touched.add(rel);
                WorldArchive.extract(z, entry, dir, rel);
                put += rel.endsWith(".mca") ? 1 : 0;
            }
        }
        // Region files that exist now but not in the backup: that land was not generated yet, so it goes too.
        Path base = p.area().within() == null || ".".equals(p.area().within()) ? dir : dir.resolve(p.area().within());
        if (Files.isDirectory(base)) {
            List<String> now;
            try (Stream<Path> s = Files.walk(base, 3)) {
                now = s.filter(Files::isRegularFile).map(f -> dir.relativize(f).toString().replace('\\', '/'))
                        .filter(rel -> p.area().covers(rel) && !fromBackup.contains(rel)).toList();
            }
            for (String rel : now) {
                keep(dir, kept, rel);
                touched.add(rel);
                Files.delete(dir.resolve(rel));
                removed += rel.endsWith(".mca") ? 1 : 0;
            }
        }
        return p.world() + " " + p.area() + " from " + p.zip() + " (" + put + " region files put back"
                + (removed > 0 ? ", " + removed + " removed" : "") + "); the files as they were are in "
                + root.relativize(kept).toString().replace('\\', '/');
    }

    /** Copies a file of the world, before it is replaced, into the kept folder. */
    private static void keep(Path dir, Path kept, String rel) throws IOException {
        Path now = dir.resolve(rel);
        if (Files.isRegularFile(now)) {
            Path to = kept.resolve(rel);
            Files.createDirectories(to.getParent());
            Files.copy(now, to, StandardCopyOption.REPLACE_EXISTING);
        }
    }

    /** A crash between the two renames must not leave an empty path for world generation. */
    private String interrupted(Path active) {
        String status = "Interrupted restore. Check the world and backup in " + active
                + " before removing this file. No plans were run.";
        try {
            RestoreIntent intent = GSON.fromJson(Files.readString(active), RestoreIntent.class);
            Plan plan = intent.plan();
            Path dir = worldDir(plan);
            Path kept = Path.of(intent.backup()).normalize();
            if (plan.area() == null && Files.notExists(dir) && Files.isDirectory(kept)
                    && replacedDir().equals(kept.getParent())
                    && kept.getFileName().toString().startsWith(slotPrefix(plan))) {
                move.run(kept, dir);
                return status + " Restored the original directory " + dir + ".";
            }
            return status;
        } catch (IOException | RuntimeException e) {
            return status + " Could not recover automatically: " + e.getMessage();
        }
    }

    private record RestoreIntent(Plan plan, String backup) { }

    private static String slotPrefix(Plan p) {
        String name = p.world().replaceAll("[^A-Za-z0-9._-]", "_");
        return name.substring(0, Math.min(48, name.length())) + "-"
                + UUID.nameUUIDFromBytes(p.folder().getBytes(StandardCharsets.UTF_8)) + "-";
    }

    private void prune(String prefix, Path kept, List<String> lines) {
        try (DirectoryStream<Path> dirs = Files.newDirectoryStream(replacedDir(), prefix + "*")) {
            for (Path old : dirs) {
                String suffix = old.getFileName().toString().substring(prefix.length());
                if (!old.equals(kept) && suffix.matches("[0-9]{8}-[0-9]{6}-[a-f0-9-]{36}")) deleteTree(old);
            }
        } catch (IOException e) {
            lines.add("Could not remove an older backup: " + e.getMessage());
        }
    }

    private Path worldDir(Plan p) throws IOException {
        Path dir = root.resolve(p.folder()).normalize();
        if (!dir.startsWith(root) || dir.equals(root)) {
            throw new IOException("the world folder is not inside the server folder");
        }
        return dir;
    }

    private Path backupFile(String name) throws IOException {
        if (name == null || !name.matches("[A-Za-z0-9._~-]+\\.zip")) {
            throw new IOException("give the file name of a backup in backups/worlds (see list_world_backups)");
        }
        Path zip = backups.resolve(name).normalize();
        if (!zip.getParent().equals(backups) || !Files.isRegularFile(zip)) {
            throw new IOException("there is no backup named " + name + " (see list_world_backups)");
        }
        return zip;
    }

    private void save(List<Plan> plans) throws IOException {
        if (plans.isEmpty()) {
            Files.deleteIfExists(planFile);
            return;
        }
        Files.createDirectories(planFile.getParent());
        Path part = planFile.resolveSibling(planFile.getFileName() + ".part");
        Files.writeString(part, GSON.toJson(plans), StandardCharsets.UTF_8);
        Files.move(part, planFile, StandardCopyOption.REPLACE_EXISTING, StandardCopyOption.ATOMIC_MOVE);
    }

    static void deleteTree(Path dir) throws IOException {
        if (!Files.exists(dir)) {
            return;
        }
        Files.walkFileTree(dir, new SimpleFileVisitor<>() {
            @Override
            public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) throws IOException {
                Files.delete(file);
                return FileVisitResult.CONTINUE;
            }

            @Override
            public FileVisitResult postVisitDirectory(Path d, IOException e) throws IOException {
                Files.delete(d);
                return FileVisitResult.CONTINUE;
            }
        });
    }

    /** For messages: the plans, one per line. */
    public static String describe(List<Plan> plans) {
        StringBuilder s = new StringBuilder();
        plans.stream().sorted(Comparator.comparing(Plan::world)).forEach(p -> s.append(p.describe()).append('\n'));
        return s.toString().strip();
    }
}
