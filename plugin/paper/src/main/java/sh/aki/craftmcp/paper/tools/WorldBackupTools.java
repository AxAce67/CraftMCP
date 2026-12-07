package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import org.bukkit.Bukkit;
import org.bukkit.World;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.WorldBackups;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.atomic.AtomicBoolean;

/** Zips worlds while the server runs (saved first, auto-save paused meanwhile), and lists the backups. */
public final class WorldBackupTools {

    private final Plugin plugin;
    private final WorldBackups backups;
    private final Path root;
    private final AtomicBoolean running = new AtomicBoolean();

    public WorldBackupTools(Plugin plugin, Path serverRoot, int keep) {
        this.plugin = plugin;
        this.root = serverRoot;
        this.backups = new WorldBackups(serverRoot.resolve("backups/worlds"), keep);
    }

    public List<Tool> tools() {
        return List.of(new Backup(), new ListBackups());
    }

    private final class Backup extends BaseTool {
        Backup() {
            super("backup_world", Level.MODIFY, "Backs up worlds into a zip in backups/worlds while the server runs:"
                    + " the world is saved first and auto-save is paused while zipping. Keeps the newest "
                    + "few per world. Do it before risky changes (WorldEdit, new plugins, updates). Restoring needs the"
                    + " server stopped, so it is done by hand.", Schema.object()
                    .string("world", "Only this world (default: all).", false)
                    .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String only = Schema.string(args, "world", "").trim();
            if (!running.compareAndSet(false, true)) {
                return CompletableFuture.completedFuture(ToolResult.error("A backup is already running."));
            }
            return onMain(plugin, () -> {
                Map<World, Boolean> autosave = new LinkedHashMap<>();
                for (World w : Bukkit.getWorlds()) {
                    if (only.isEmpty() || w.getName().equalsIgnoreCase(only)) {
                        w.save();
                        autosave.put(w, w.isAutoSave());
                        w.setAutoSave(false);
                    }
                }
                return autosave;
            }).thenCompose(autosave -> {
                if (autosave.isEmpty()) {
                    return CompletableFuture.completedFuture(ToolResult.error("No world named " + only + "."));
                }
                return offMain(() -> {
                    StringBuilder s = new StringBuilder();
                    boolean failed = false;
                    for (World w : autosave.keySet()) {
                        try {
                            WorldBackups.Made m = backups.backup(w.getWorldFolder().toPath(), w.getName());
                            s.append("Backed up ").append(w.getName()).append(": ")
                                    .append(root.relativize(m.zip()).toString().replace('\\', '/')).append(" (")
                                    .append(WorldBackups.human(m.bytes())).append(", ").append(m.files()).append(" files)\n");
                            m.removed().forEach(r -> s.append("  removed the old backup ").append(r).append('\n'));
                        } catch (IOException e) {
                            failed = true;
                            s.append("Could not back up ").append(w.getName()).append(": ").append(e.getMessage()).append('\n');
                        }
                    }
                    return failed ? ToolResult.error(s.toString().strip()) : ToolResult.ok(s.toString().strip());
                }).whenComplete((r, e) -> Bukkit.getScheduler().runTask(plugin,
                        () -> autosave.forEach(World::setAutoSave)));
            }).whenComplete((r, e) -> running.set(false));
        }
    }

    private final class ListBackups extends BaseTool {
        ListBackups() {
            super("list_world_backups", Level.READ, "The world backups in backups/worlds, newest first, with their size,"
                    + " and the free disk space.", Schema.object().build());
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
                        s.append(p.getFileName()).append("  ").append(WorldBackups.human(Files.size(p))).append("  ")
                                .append(Instant.ofEpochMilli(Files.getLastModifiedTime(p).toMillis()).toString()
                                        .substring(0, 16).replace('T', ' ')).append(" UTC\n");
                    }
                    Path store = Files.isDirectory(backups.dir()) ? backups.dir() : root;
                    s.append("Free disk space: ").append(WorldBackups.human(Files.getFileStore(store).getUsableSpace()));
                    return ToolResult.ok(s.toString());
                } catch (IOException e) {
                    return ToolResult.error("Could not list the backups: " + e.getMessage());
                }
            });
        }
    }
}
