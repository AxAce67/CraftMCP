package sh.aki.craftmcp.fabric.tools;

import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.storage.LevelResource;
import sh.aki.craftmcp.common.ObjectStore;
import sh.aki.craftmcp.common.tools.WorldBackupTools;
import sh.aki.craftmcp.fabric.Server;

import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CompletableFuture;
import java.util.logging.Logger;

/**
 * World backups on Fabric. A vanilla save keeps every dimension in one folder, so the world is that whole folder
 * (named as level-name in server.properties).
 */
public final class FabricWorldBackups extends WorldBackupTools {

    private final Server server;

    public FabricWorldBackups(Server server, Path serverRoot, Path dataDir, int keep, ObjectStore.Config storage,
                              int storageKeep, Logger log) {
        super(serverRoot, dataDir, keep, storage, storageKeep, log);
        this.server = server;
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
    protected String noAreaRestore() {
        return "On Fabric the world folder holds every dimension, so only the whole world can be put back. Leave out"
                + " x1, z1, x2, z2.";
    }
}
