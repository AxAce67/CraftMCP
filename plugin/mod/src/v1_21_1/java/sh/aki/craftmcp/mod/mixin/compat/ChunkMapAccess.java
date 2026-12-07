package sh.aki.craftmcp.mod.mixin.compat;

import net.minecraft.server.level.ChunkHolder;
import net.minecraft.server.level.ChunkMap;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.gen.Invoker;

/** The loaded chunks, which 1.21.1 keeps protected. */
@Mixin(ChunkMap.class)
public interface ChunkMapAccess {

    @Invoker("getChunks")
    Iterable<ChunkHolder> craftmcp$chunks();
}
