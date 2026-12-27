package sh.aki.craftmcp.mod.mixin.compat;

import net.minecraft.server.level.ChunkMap;
import net.minecraft.world.level.chunk.LevelChunk;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Invoker;

import java.util.function.Consumer;

/** The chunks that tick block entities; not public before 26.2. */
@Mixin(ChunkMap.class)
public interface ChunkMapAccess {

    @Invoker("forEachBlockTickingChunk")
    void craftmcp$forEachTickingChunk(Consumer<LevelChunk> each);
}
