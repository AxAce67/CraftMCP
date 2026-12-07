package sh.aki.craftmcp.mod.tools;

import sh.aki.craftmcp.mod.Compat;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.dimension.DimensionType;
import net.minecraft.world.level.storage.LevelResource;
import sh.aki.craftmcp.common.ObjectStore;
import sh.aki.craftmcp.common.tools.WorldBackupTools;
import sh.aki.craftmcp.mod.Platform;
import sh.aki.craftmcp.mod.Server;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.logging.Logger;

/**
 * World backups on a modded server. A vanilla save keeps every dimension in one folder, so the world is that whole
 * folder (named as level-name in server.properties), and an area is put back in one dimension.
 */
public final class ModWorldBackups extends WorldBackupTools {

    private final Server server;
    /** Each dimension's id and its folder inside the world folder, e.g. dimensions/minecraft/the_nether. */
    private final Map<String, String> dimensions = new LinkedHashMap<>();

    /** Made on the server thread, once the worlds are loaded. */
    public ModWorldBackups(Server server, Platform platform, Path serverRoot, Path dataDir, int keep,
                           ObjectStore.Config storage, int storageKeep, Logger log) {
        super(serverRoot, dataDir, keep, storage, storageKeep, log);
        this.server = server;
        Path world = folder();
        for (ServerLevel level : server.get().getAllLevels()) {
            Path dir = DimensionType.getStorageFolder(level.dimension(), world).toAbsolutePath().normalize();
            String rel = dir.equals(world) ? "" : world.relativize(dir).toString().replace('\\', '/');
            dimensions.put(Compat.id(level.dimension()), rel);
        }
    }

    private Path folder() {
        return server.get().getWorldPath(LevelResource.ROOT).toAbsolutePath().normalize();
    }

    private String name() {
        Path f = folder();
        return f.getFileName() == null ? "world" : f.getFileName().toString();
    }

    @Override
    protected CompletableFuture<List<Paused>> pause(List<String> only) {
        return server.supply(() -> {
            if (!only.isEmpty() && only.stream().noneMatch(n -> n.equalsIgnoreCase(name()))) {
                return List.of();
            }
            server.get().saveEverything(true, true, true);
            List<Boolean> was = new ArrayList<>();
            for (ServerLevel level : server.get().getAllLevels()) {
                was.add(level.noSave);
                level.noSave = true;
            }
            return List.of(new Paused(name(), folder(), was));
        });
    }

    @Override
    @SuppressWarnings("unchecked")
    protected void resume(List<Paused> worlds) {
        server.run(() -> {
            for (Paused p : worlds) {
                List<Boolean> was = (List<Boolean>) p.state();
                int i = 0;
                for (ServerLevel level : server.get().getAllLevels()) {
                    if (i < was.size()) {
                        level.noSave = was.get(i++);
                    }
                }
            }
        });
    }

    @Override
    protected CompletableFuture<Path> folderOf(String world) {
        return server.supply(() -> world.equalsIgnoreCase(name()) ? folder() : null);
    }

    @Override
    protected String dimensionHelp() {
        return "With an area: the dimension it is in, e.g. minecraft:the_nether (default: minecraft:overworld). The"
                + " other dimensions stay as they are.";
    }

    @Override
    protected String[] dimensionFolder(String dimension) {
        String id = Dimensions.id(dimension.isEmpty() ? "overworld" : dimension);
        String rel = dimensions.get(id);
        if (rel == null) {
            throw new IllegalArgumentException("No dimension " + id + ". There are: " + String.join(", ", dimensions.keySet()));
        }
        // An empty folder is the world folder itself (the older layout of the overworld): only its own
        // region/r.X.Z.mca, not those of the dimensions in folders below it (DIM-1/region, ...).
        return new String[]{rel.isEmpty() ? "." : rel, id};
    }
}
