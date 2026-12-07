package sh.aki.craftmcp.paper.tools;

import org.bukkit.Bukkit;
import org.bukkit.World;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.ObjectStore;
import sh.aki.craftmcp.common.tools.WorldBackupTools;
import sh.aki.craftmcp.paper.Tasks;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;

/** World backups on Paper and Folia. */
public final class PaperWorldBackups extends WorldBackupTools {

    private final Plugin plugin;

    public PaperWorldBackups(Plugin plugin, Path serverRoot, int keep, ObjectStore.Config storage, int storageKeep) {
        super(serverRoot, plugin.getDataFolder().toPath(), keep, storage, storageKeep, plugin.getLogger());
        this.plugin = plugin;
    }

    @Override
    protected CompletableFuture<List<Paused>> pause(List<String> only) {
        return Tasks.supply(plugin, () -> {
            List<Paused> paused = new ArrayList<>();
            for (World w : Bukkit.getWorlds()) {
                if (only.isEmpty() || only.stream().anyMatch(n -> n.equalsIgnoreCase(w.getName()))) {
                    if (!Tasks.FOLIA) {
                        // Folia saves region by region and cannot save a whole world on request
                        w.save();
                    }
                    paused.add(new Paused(w.getName(), w.getWorldFolder().toPath(), w.isAutoSave()));
                    w.setAutoSave(false);
                }
            }
            return paused;
        });
    }

    @Override
    protected void resume(List<Paused> worlds) {
        Tasks.global(plugin, () -> worlds.forEach(p -> {
            World w = Bukkit.getWorld(p.name());
            if (w != null) {
                w.setAutoSave((Boolean) p.state());
            }
        }));
    }

    @Override
    protected CompletableFuture<Path> folderOf(String world) {
        return Tasks.supply(plugin, () -> {
            World w = Bukkit.getWorld(world);
            return w == null ? null : w.getWorldFolder().toPath();
        });
    }

    @Override
    protected String note() {
        return Tasks.FOLIA ? "(Folia can't save a world on request, so this holds what was last auto-saved.)" : "";
    }
}
