package sh.aki.craftmcp.mod;

import net.minecraft.core.BlockPos;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.MenuProvider;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.ButtonBlock;
import net.minecraft.world.level.block.DoorBlock;
import net.minecraft.world.level.block.FenceGateBlock;
import net.minecraft.world.level.block.LeverBlock;
import net.minecraft.world.level.block.TrapDoorBlock;
import net.minecraft.world.level.block.state.BlockState;
import sh.aki.craftmcp.common.BlockLog;

/** Where the mixins report what players do to blocks; on to the block log while CraftMCP runs. */
public final class BlockEvents {

    private static volatile BlockLog log;

    private BlockEvents() {
    }

    static void use(BlockLog blockLog) {
        log = blockLog;
    }

    public static void broke(ServerPlayer player, BlockState state, BlockPos pos) {
        record(player, BlockLog.Action.BREAK, state, pos);
    }

    public static void placed(ServerPlayer player, BlockPos pos) {
        record(player, BlockLog.Action.PLACE, player.level().getBlockState(pos), pos);
    }

    /** A click on a block: recorded for containers, doors, gates, buttons and levers, as CoreProtect does. */
    public static void used(ServerPlayer player, Level level, BlockPos pos) {
        BlockState state = level.getBlockState(pos);
        if (level.getBlockEntity(pos) instanceof MenuProvider || state.getBlock() instanceof DoorBlock
                || state.getBlock() instanceof TrapDoorBlock || state.getBlock() instanceof FenceGateBlock
                || state.getBlock() instanceof ButtonBlock || state.getBlock() instanceof LeverBlock) {
            record(player, BlockLog.Action.USE, state, pos);
        }
    }

    private static void record(ServerPlayer player, BlockLog.Action action, BlockState state, BlockPos pos) {
        BlockLog l = log;
        if (l == null || state.isAir()) {
            return;
        }
        l.record(player.getGameProfile().name(), action, BuiltInRegistries.BLOCK.getKey(state.getBlock()).getPath(),
                player.level().dimension().identifier().toString(), pos.getX(), pos.getY(), pos.getZ());
    }
}
