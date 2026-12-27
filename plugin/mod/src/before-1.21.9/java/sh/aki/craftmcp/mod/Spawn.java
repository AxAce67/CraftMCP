package sh.aki.craftmcp.mod;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;

/** Where players start. Before 1.21.9. */
public final class Spawn {

    private Spawn() {
    }

    public static BlockPos spawn(ServerLevel level) {
        return level.getSharedSpawnPos();
    }
}
