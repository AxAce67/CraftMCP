package sh.aki.craftmcp.paper.tools;

import org.bukkit.Bukkit;
import org.bukkit.World;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.ObjectStore;
import sh.aki.craftmcp.common.tools.WorldBackupTools;
import sh.aki.craftmcp.paper.Tasks;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/**
 * World backups on Paper and Folia.
 *
 * <p>Up to Minecraft 1.21 every world is its own folder next to the server (world, world_nether, world_the_end).
 * From 26.1 the dimensions live inside one save folder (world/dimensions/minecraft/the_nether), with level.dat and
 * the player data at its top, and a world's own folder is only its dimension. There the whole save folder is backed
 * up and put back as one, like on a vanilla server, and an area is put back in one dimension.
 */
public final class PaperWorldBackups extends WorldBackupTools {

    private final Plugin plugin;
    private final Path root;
    /** For the shared layout: each world's dimension folder inside its save folder, by world name (lower case). */
    private volatile Map<String, Dimension> dimensions = Map.of();

    private record Dimension(String world, Path save, String folder, String id) {
    }

    public PaperWorldBackups(Plugin plugin, Path serverRoot, int keep, ObjectStore.Config storage, int storageKeep) {
        super(serverRoot, plugin.getDataFolder().toPath(), keep, storage, storageKeep, plugin.getLogger());
        this.plugin = plugin;
        this.root = serverRoot.toAbsolutePath().normalize();
        refresh();
    }

    /** Main thread: notes which worlds sit inside a shared save folder. */
    private void refresh() {
        Map<String, Dimension> found = new LinkedHashMap<>();
        for (World w : Bukkit.getWorlds()) {
            Path folder = w.getWorldFolder().toPath().toAbsolutePath().normalize();
            Path save = saveFolder(folder);
            if (!save.equals(folder)) {
                found.put(w.getName().toLowerCase(Locale.ROOT), new Dimension(w.getName(), save,
                        save.relativize(folder).toString().replace('\\', '/'), w.getKey().toString()));
            }
        }
        dimensions = found;
    }

    /** The folder right below the server's folder that holds this one; the folder itself in the older layout. */
    private Path saveFolder(Path folder) {
        Path p = folder;
        while (p.getParent() != null && !p.getParent().equals(root)) {
            p = p.getParent();
        }
        return p.getParent() == null ? folder : p;
    }

    /** The save folder a name stands for (a world in it, or the folder's own name); null when it is not shared. */
    private Dimension shared(String name) {
        String n = name.toLowerCase(Locale.ROOT);
        Dimension d = dimensions.get(n);
        if (d != null) {
            return d;
        }
        return dimensions.values().stream().filter(x -> x.save().getFileName().toString().equalsIgnoreCase(n))
                .findFirst().orElse(null);
    }

    @Override
    protected CompletableFuture<List<Paused>> pause(List<String> only) {
        return Tasks.supply(plugin, () -> {
            refresh();
            List<Paused> paused = new ArrayList<>();
            Map<Path, Map<String, Boolean>> saves = new LinkedHashMap<>();
            for (World w : Bukkit.getWorlds()) {
                Dimension d = dimensions.get(w.getName().toLowerCase(Locale.ROOT));
                // Asking for one world of a shared save folder backs up the whole folder.
                boolean wanted = only.isEmpty() || only.stream().anyMatch(n -> n.equalsIgnoreCase(w.getName())
                        || (d != null && shared(n) != null && shared(n).save().equals(d.save())));
                if (!wanted) {
                    continue;
                }
                if (!Tasks.FOLIA) {
                    // Folia saves region by region and cannot save a whole world on request
                    w.save();
                }
                if (d == null) {
                    paused.add(new Paused(w.getName(), w.getWorldFolder().toPath(), Map.of(w.getName(), w.isAutoSave())));
                } else {
                    saves.computeIfAbsent(d.save(), k -> new HashMap<>()).put(w.getName(), w.isAutoSave());
                }
                w.setAutoSave(false);
            }
            saves.forEach((save, was) -> paused.add(new Paused(save.getFileName().toString(), save, was)));
            return paused;
        });
    }

    @Override
    @SuppressWarnings("unchecked")
    protected void resume(List<Paused> worlds) {
        Tasks.global(plugin, () -> worlds.forEach(p -> ((Map<String, Boolean>) p.state()).forEach((name, was) -> {
            World w = Bukkit.getWorld(name);
            if (w != null) {
                w.setAutoSave(was);
            }
        })));
    }

    @Override
    protected CompletableFuture<Path> folderOf(String world) {
        return Tasks.supply(plugin, () -> {
            refresh();
            Dimension d = shared(world);
            if (d != null) {
                return d.save();
            }
            World w = Bukkit.getWorld(world);
            return w == null ? null : w.getWorldFolder().toPath();
        });
    }

    @Override
    protected String dimensionHelp() {
        return dimensions.isEmpty() ? null : "With an area: the world it is in, e.g. world_nether or minecraft:the_nether"
                + " (default: the overworld). The other dimensions stay as they are.";
    }

    @Override
    protected String[] dimensionFolder(String dimension) {
        Map<String, Dimension> dims = dimensions;
        if (dims.isEmpty()) {
            return null;
        }
        String n = dimension.isEmpty() ? "minecraft:overworld" : dimension.toLowerCase(Locale.ROOT);
        String id = n.contains(":") ? n : switch (n) {
            case "overworld" -> "minecraft:overworld";
            case "nether" -> "minecraft:the_nether";
            case "end" -> "minecraft:the_end";
            default -> "minecraft:" + n;
        };
        Dimension d = dims.get(n);
        if (d == null) {
            d = dims.values().stream().filter(x -> x.id().equals(id)).findFirst().orElse(null);
        }
        if (d == null) {
            throw new IllegalArgumentException("No world or dimension " + dimension + ". There are: "
                    + String.join(", ", dims.values().stream().map(x -> x.world() + " (" + x.id() + ")").toList()));
        }
        return new String[]{d.folder(), d.id()};
    }

    @Override
    protected String note() {
        return Tasks.FOLIA ? "(Folia can't save a world on request, so this holds what was last auto-saved.)" : "";
    }
}
