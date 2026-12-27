package sh.aki.craftmcp.mod;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;

/** Where players start. 1.21.9 and later. */
public final class Spawn {

    private Spawn() {
    }

    public static BlockPos spawn(ServerLevel level) {
        return level.getRespawnData().pos();
    }
}
