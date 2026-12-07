package sh.aki.craftmcp.mod.mixin;

import net.minecraft.core.BlockPos;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.level.ServerPlayerGameMode;
import net.minecraft.world.InteractionHand;
import net.minecraft.world.InteractionResult;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.level.Level;
import net.minecraft.world.level.block.state.BlockState;
import net.minecraft.world.phys.BlockHitResult;
import org.spongepowered.asm.mixin.Final;
import org.spongepowered.asm.mixin.Mixin;
import org.spongepowered.asm.mixin.Shadow;
import org.spongepowered.asm.mixin.Unique;
import org.spongepowered.asm.mixin.injection.At;
import org.spongepowered.asm.mixin.injection.Inject;
import org.spongepowered.asm.mixin.injection.callback.CallbackInfoReturnable;
import sh.aki.craftmcp.mod.BlockEvents;

/** Blocks a player breaks, and blocks they click (chests, doors, ...), for the block log. */
@Mixin(ServerPlayerGameMode.class)
public abstract class ServerPlayerGameModeMixin {

    @Shadow
    protected ServerLevel level;

    @Shadow
    @Final
    protected ServerPlayer player;

    @Unique
    private BlockState craftmcp$before;

    @Inject(method = "destroyBlock", at = @At("HEAD"))
    private void craftmcp$beforeBreak(BlockPos pos, CallbackInfoReturnable<Boolean> cir) {
        craftmcp$before = level.getBlockState(pos);
    }

    @Inject(method = "destroyBlock", at = @At("RETURN"))
    private void craftmcp$afterBreak(BlockPos pos, CallbackInfoReturnable<Boolean> cir) {
        BlockState state = craftmcp$before;
        craftmcp$before = null;
        if (state != null && Boolean.TRUE.equals(cir.getReturnValue())) {
            BlockEvents.broke(player, state, pos.immutable());
        }
    }

    @Inject(method = "useItemOn", at = @At("RETURN"))
    private void craftmcp$afterUse(ServerPlayer who, Level world, ItemStack item, InteractionHand hand,
                                   BlockHitResult hit, CallbackInfoReturnable<InteractionResult> cir) {
        // sneaking with something in hand places it instead of opening the block
        if (cir.getReturnValue() != null && cir.getReturnValue().consumesAction()
                && !(who.isSecondaryUseActive() && !item.isEmpty())) {
            BlockEvents.used(who, world, hit.getBlockPos());
        }
    }
}
