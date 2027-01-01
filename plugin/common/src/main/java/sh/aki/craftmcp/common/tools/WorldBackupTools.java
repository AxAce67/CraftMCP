package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.ObjectStore;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.WorldBackups;
import sh.aki.craftmcp.common.WorldRestore;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicBoolean;
import java.util.logging.Logger;

/**
 * World backups for any platform; a platform says how to save a world, pause and resume its auto-save, and where
 * a world's folder is.
 *
 * <p>Zips worlds while the server runs (saved first, auto-save paused meanwhile), lists the backups, optionally every
 * day at a set time, and plans restores, which are done at the next start (see {@link WorldRestore}).
 */
public abstract class WorldBackupTools {

    /** A world saved and with its auto-save paused, ready to zip; {@code state} is what resume needs. */
    public record Paused(String name, Path folder, Object state) {
    }

    private final java.util.logging.Logger log;
    private final WorldBackups backups;
    private final WorldRestore restore;
    private final Path root;
    /** One for the server, not per instance: /craftmcp reload makes a new instance while a backup may still run. */
    private static final AtomicBoolean RUNNING = new AtomicBoolean();
    private ScheduledExecutorService daily;
    private final ObjectStore storage;
    private final int storageKeep;

    /** {@code storage} may be null: backups then stay on this disk only. */
    protected WorldBackupTools(Path serverRoot, Path dataDir, int keep, ObjectStore.Config storage, int storageKeep,
                               java.util.logging.Logger log) {
        this.log = log;
        this.root = serverRoot;
        this.backups = new WorldBackups(serverRoot.resolve("backups/worlds"), keep);
        this.restore = restore(serverRoot, dataDir);
        backups.protect(name -> {
            try {
                return restore.pending().stream().anyMatch(p -> p.zip().equals(name));
            } catch (IOException e) {
                return true;
            }
        });
        this.storage = storage == null ? null : new ObjectStore(storage);
        this.storageKeep = storageKeep;
    }

    /** Copies a new backup to the storage and drops the oldest copies there; a line for the result. */
    private String upload(WorldBackups.Made m, String world) {
        if (storage == null) {
            return "";
        }
        String name = m.zip().getFileName().toString();
        try {
            String key = storage.put(m.zip(), name);
            List<String> gone = m.unreadable().isEmpty()
                    ? storage.prune(name.replaceAll("\\d{8}-\\d{6}\\.zip$", ""), storageKeep) : List.of();
            StringBuilder s = new StringBuilder("  copied to s3://").append(storage.config().bucket()).append('/').append(key).append('\n');
            gone.forEach(g -> s.append("  removed the old copy ").append(g).append('\n'));
            return s.toString();
        } catch (IOException | RuntimeException e) {
            log.warning("Could not copy the backup of " + world + " to " + storage.config().where() + ": " + e.getMessage());
            return "  NOT copied to " + storage.config().where() + ": " + e.getMessage() + " (the backup on this disk is fine)\n";
        }
    }

    /** The restore planner; also used before the worlds load, when there are no tools yet. */
    public static WorldRestore restore(Path serverRoot, Path dataDir) {
        return new WorldRestore(serverRoot, serverRoot.resolve("backups/worlds"), dataDir);
    }

    /** On the server thread: save the worlds named (all when empty) and pause their auto-save. */
    protected abstract CompletableFuture<List<Paused>> pause(List<String> only);

    /** Turns auto-save back to what it was. */
    protected abstract void resume(List<Paused> worlds);

    /** The folder of a loaded world, or null when there is no such world. */
    protected abstract CompletableFuture<Path> folderOf(String world);

    /** Whether only an area may be put back; null when it may, else why not. */
    protected String noAreaRestore() {
        return null;
    }

    /**
     * For a world folder that holds several dimensions: what the dimension argument of restore_world means, or null
     * when each world is one dimension.
     */
    protected String dimensionHelp() {
        return null;
    }

    /**
     * The folder of a dimension inside the world folder, and its name, for an area restore; null for anywhere.
     *
     * @throws IllegalArgumentException for a dimension that does not exist
     */
    protected String[] dimensionFolder(String dimension) {
        return null;
    }

    /** A line added to each backup's result, e.g. when the platform cannot save on request. */
    protected String note() {
        return "";
    }

    public List<Tool> tools() {
        return List.of(new Backup(), new ListBackups(), new Restore(), new CancelRestore());
    }

    /** Backs up the given worlds (all when empty) every day at a time of the server's clock. */
    public void startDaily(LocalTime at, List<String> worlds, int keep, Logger log) {
        stopDaily();
        ScheduledExecutorService timer = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "CraftMCP daily backup");
            t.setDaemon(true);
            return t;
        });
        daily = timer;
        Runnable[] next = new Runnable[1];
        next[0] = () -> {
            LocalDateTime now = LocalDateTime.now();
            LocalDateTime run = now.toLocalDate().atTime(at);
            if (!run.isAfter(now)) {
                run = run.plusDays(1);
            }
            timer.schedule(() -> {
                log.info("Daily world backup");
                backupNow(worlds).whenComplete((r, e) -> {
                    if (e != null || r.error()) {
                        log.warning("Daily world backup failed: " + (e != null ? e : r.text()));
                    } else {
                        log.info(r.text());
                    }
                });
                next[0].run();
            }, Duration.between(now, run).toMillis(), TimeUnit.MILLISECONDS);
        };
        next[0].run();
        log.info("World backups every day at " + at + " (server time), keeping the newest " + keep + " per world");
    }

    public void stopDaily() {
        if (daily != null) {
            daily.shutdownNow();
            daily = null;
        }
    }

    /** Backs up worlds now: the ones named, or all when the list is empty. */
    public CompletableFuture<ToolResult> backupNow(List<String> only) {
        if (!RUNNING.compareAndSet(false, true)) {
            return CompletableFuture.completedFuture(ToolResult.error("A backup is already running."));
        }
        return pause(only).thenCompose(paused -> {
            if (paused.isEmpty()) {
                return CompletableFuture.completedFuture(ToolResult.error("No world named " + String.join(", ", only) + "."));
            }
            return CompletableFuture.supplyAsync(() -> {
                StringBuilder s = new StringBuilder();
                boolean failed = false;
                for (Paused w : paused) {
                    try {
                        WorldBackups.Made m = backups.backup(w.folder(), w.name());
                        s.append("Backed up ").append(w.name()).append(": ")
                                .append(root.relativize(m.zip()).toString().replace('\\', '/')).append(" (")
                                .append(WorldBackups.human(m.bytes())).append(", ").append(m.files()).append(" files)\n");
                        m.removed().forEach(r -> s.append("  removed the old backup ").append(r).append('\n'));
                        if (!m.unreadable().isEmpty()) {
                            failed = true;
                            s.append("  NOT COMPLETE: ").append(m.unreadable().size()).append(" files could not be read and are not in it: ")
                                    .append(String.join(", ", m.unreadable().subList(0, Math.min(10, m.unreadable().size()))))
                                    .append(m.unreadable().size() > 10 ? ", ..." : "").append(". Older backups were kept. Try again.\n");
                        }
                        s.append(upload(m, w.name()));
                    } catch (IOException e) {
                        failed = true;
                        s.append("Could not back up ").append(w.name()).append(": ").append(e.getMessage()).append('\n');
                    }
                }
                s.append(note());
                return failed ? ToolResult.error(s.toString().strip()) : ToolResult.ok(s.toString().strip());
            }).whenComplete((r, e) -> resume(paused));
        }).whenComplete((r, e) -> RUNNING.set(false));
    }

    private final class Backup extends SimpleTool {
        Backup() {
            super("backup_world", Level.MODIFY, "Backs up worlds into a zip in backups/worlds while the server runs:"
                    + " the world is saved first and auto-save is paused while zipping. Keeps the newest "
                    + "few per world, and copies them to the external storage (S3 and the like) when one is set up. Do it before risky changes (WorldEdit, new plugins, updates). restore_world puts"
                    + " one back.", Schema.object()
                    .string("world", "Only this world (default: all).", false)
                    .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String only = Schema.string(args, "world", "").trim();
            return backupNow(only.isEmpty() ? List.of() : List.of(only));
        }
    }

    private final class ListBackups extends SimpleTool {
        ListBackups() {
            super("list_world_backups", Level.READ, "The world backups in backups/worlds, newest first, with their size,"
                    + " those only in the external storage when one is set up, the free disk space, a restore waiting for the next start and what the last one did.",
                    Schema.object().build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            return offMain(() -> {
                try {
                    List<Path> all = backups.list();
                    StringBuilder s = new StringBuilder();
                    if (all.isEmpty()) {
                        s.append("There are no world backups yet.\n");
                    }
                    for (Path p : all) {
                        String filename = p.getFileName().toString();
                        String original = WorldBackups.originalName(filename);
                        if (filename.startsWith("~") && !original.isBlank()) s.append(original).append("  ");
                        s.append(p.getFileName()).append("  ").append(WorldBackups.human(Files.size(p))).append("  ")
                                .append(Instant.ofEpochMilli(Files.getLastModifiedTime(p).toMillis()).toString()
                                        .substring(0, 16).replace('T', ' ')).append(" UTC\n");
                    }
                    if (storage != null) {
                        try {
                            List<String> local = all.stream().map(p -> p.getFileName().toString()).toList();
                            List<ObjectStore.Item> remote = storage.list("");
                            StringBuilder only = new StringBuilder();
                            for (int i = remote.size() - 1; i >= 0; i--) {
                                ObjectStore.Item it = remote.get(i);
                                String n = it.key().substring(storage.config().prefix().length());
                                if (n.matches("[A-Za-z0-9._~-]+\\.zip") && !local.contains(n)) {
                                    only.append(n).append("  ").append(WorldBackups.human(it.size())).append("  ")
                                            .append(it.modified().toString().substring(0, 16).replace('T', ' ')).append(" UTC\n");
                                }
                            }
                            s.append("Copies are also kept in ").append(storage.config().where()).append('\n');
                            if (!only.isEmpty()) {
                                s.append("Only in ").append(storage.config().where())
                                        .append(" (restore_world fetches them):\n").append(only);
                            }
                        } catch (IOException | RuntimeException e) {
                            s.append("Could not list ").append(storage.config().where()).append(": ").append(e.getMessage()).append('\n');
                        }
                    }
                    Path store = Files.isDirectory(backups.dir()) ? backups.dir() : root;
                    s.append("Free disk space: ").append(WorldBackups.human(Files.getFileStore(store).getUsableSpace()));
                    List<WorldRestore.Plan> plans = restore.pending();
                    if (!plans.isEmpty()) {
                        s.append("\n\nWaiting for the next start (restore_world):\n").append(WorldRestore.describe(plans));
                    }
                    String last = restore.lastResult();
                    if (!last.isEmpty()) {
                        s.append("\n\nLast restore, at the start of ").append(last);
                    }
                    return ToolResult.ok(s.toString());
                } catch (IOException e) {
                    return ToolResult.error("Could not list the backups: " + e.getMessage());
                }
            });
        }
    }

    private final class Restore extends SimpleTool {
        Restore() {
            super("restore_world", Level.DANGEROUS, "Puts a world back from a backup in backups/worlds or the"
                    + " external storage (see list_world_backups). A world in use can't be swapped, so this plans the restore and it happens"
                    + " at the next start of the server, before the worlds load; nothing changes until then. After it"
                    + " is approved, restart the server, e.g. schedule_command with \"restart\" and an announcement."
                    + " With x1, z1, x2, z2 only that area is put back, whole region files of 512 x 512 blocks"
                    + " (blocks, entities); the rest of the world stays. The world as it was is kept in"
                    + " backups/worlds/replaced. Back up first if the current state might be wanted.", Schema.object()
                    .string("backup", "The backup's file name, e.g. world-20261207-040000.zip.", true)
                    .string("world", "The world to restore. Required for ambiguous legacy names and shortened names.", false)
                    .integer("x1", "Area corner 1, x (give all four or none).", false)
                    .integer("z1", "Area corner 1, z.", false)
                    .integer("x2", "Area corner 2, x.", false)
                    .integer("z2", "Area corner 2, z.", false)
                    .stringIf(dimensionHelp() != null, "dimension", dimensionHelp())
                    .build());
        }

        /** Checked before anyone is asked to approve, so nobody approves a call that can't run. */
        @Override
        public Level level(JsonObject args) {
            int corners = corners(args);
            if (corners != 0 && corners != 4) {
                throw new IllegalArgumentException("Give all of x1, z1, x2, z2, or none.");
            }
            if (corners == 4 && noAreaRestore() != null) {
                throw new IllegalArgumentException(noAreaRestore());
            }
            if (corners == 4) {
                dimensionFolder(Schema.string(args, "dimension", "").trim());
            }
            return level();
        }

        private static int corners(JsonObject args) {
            return (int) List.of("x1", "z1", "x2", "z2").stream().filter(args::has).count();
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String backup = Schema.string(args, "backup", "").trim();
            String named = Schema.string(args, "world", "").trim();
            String world = named.isEmpty() ? WorldBackups.originalName(backup) : named;
            if (world.isBlank()) return CompletableFuture.completedFuture(
                    ToolResult.error("Cannot identify the original world unambiguously. Give world explicitly."));
            int corners = corners(args);
            String[] dim = corners == 0 ? null : dimensionFolder(Schema.string(args, "dimension", "").trim());
            WorldRestore.Area area = corners == 0 ? null : new WorldRestore.Area(Schema.integer(args, "x1", 0),
                    Schema.integer(args, "z1", 0), Schema.integer(args, "x2", 0), Schema.integer(args, "z2", 0),
                    dim == null ? null : dim[0], dim == null ? null : dim[1]);
            return folderOf(world).thenApplyAsync(folder -> {
                if (folder == null) {
                    return ToolResult.error("There is no world named " + world + " on this server. Give world.");
                }
                try {
                    if (storage != null && backup.matches("[A-Za-z0-9._~-]+\\.zip")
                            && !Files.exists(backups.dir().resolve(backup))) {
                        Files.createDirectories(backups.dir());
                        Path got = backups.dir().resolve(backup);
                        storage.get(storage.config().prefix() + backup, got);
                        // the time it was made, not fetched, as the name says
                        java.util.regex.Matcher stamp = java.util.regex.Pattern.compile("(\\d{8}-\\d{6})\\.zip$").matcher(backup);
                        if (stamp.find()) {
                            Files.setLastModifiedTime(got, java.nio.file.attribute.FileTime.from(LocalDateTime.parse(stamp.group(1),
                                    java.time.format.DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss")).atZone(java.time.ZoneId.systemDefault()).toInstant()));
                        }
                    }
                    String what = restore.plan(backup, world, folder, area, context == null ? "?" : context.client());
                    return ToolResult.ok("Planned: " + what + ".\nIt happens at the next start of the server;"
                            + " nothing has changed yet. Restart the server to do it (schedule_command \"restart\""
                            + " with an announcement), or cancel_world_restore.");
                } catch (IOException e) {
                    return ToolResult.error("Could not plan the restore: " + e.getMessage());
                }
            });
        }
    }

    private final class CancelRestore extends SimpleTool {
        CancelRestore() {
            super("cancel_world_restore", Level.MODIFY, "Cancels a restore planned with restore_world that has not"
                    + " happened yet.", Schema.object()
                    .string("world", "Only this world (default: all planned restores).", false)
                    .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            return offMain(() -> {
                try {
                    List<WorldRestore.Plan> gone = restore.cancel(Schema.string(args, "world", "").trim());
                    return gone.isEmpty() ? ToolResult.error("No restore is planned.")
                            : ToolResult.ok("Cancelled: " + WorldRestore.describe(gone));
                } catch (IOException e) {
                    return ToolResult.error("Could not cancel: " + e.getMessage());
                }
            });
        }
    }
}
