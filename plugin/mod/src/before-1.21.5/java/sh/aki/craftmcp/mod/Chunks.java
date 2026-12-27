package sh.aki.craftmcp.mod;

import net.minecraft.server.level.ChunkHolder;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.world.level.chunk.LevelChunk;
import sh.aki.craftmcp.mod.mixin.compat.ChunkMapAccess;

import java.util.function.Consumer;

/** The chunks that tick. Before 1.21.5. */
public final class Chunks {

    private Chunks() {
    }

    public static void forEachTickingChunk(ServerLevel level, Consumer<LevelChunk> each) {
        for (ChunkHolder holder : ((ChunkMapAccess) level.getChunkSource().chunkMap).craftmcp$chunks()) {
            LevelChunk chunk = holder.getTickingChunk();
            if (chunk != null) {
                each.accept(chunk);
            }
        }
    }
}
