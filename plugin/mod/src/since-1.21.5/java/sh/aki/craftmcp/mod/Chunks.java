package sh.aki.craftmcp.mod;

import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.chunk.LevelChunk;
import sh.aki.craftmcp.mod.mixin.compat.ChunkMapAccess;

import java.util.function.Consumer;

/** The chunks that tick. 1.21.5 and later. */
public final class Chunks {

    private Chunks() {
    }

    public static void forEachTickingChunk(ServerLevel level, Consumer<LevelChunk> each) {
        ((ChunkMapAccess) level.getChunkSource().chunkMap).craftmcp$forEachTickingChunk(each);
    }
}
