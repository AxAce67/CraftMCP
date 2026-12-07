package sh.aki.craftmcp.paper;

import org.bukkit.block.Block;
import org.bukkit.block.data.Openable;
import org.bukkit.block.data.type.Switch;
import org.bukkit.event.EventHandler;
import org.bukkit.event.EventPriority;
import org.bukkit.event.Listener;
import org.bukkit.event.block.Action;
import org.bukkit.event.block.BlockBreakEvent;
import org.bukkit.event.block.BlockPlaceEvent;
import org.bukkit.event.player.PlayerInteractEvent;
import org.bukkit.entity.Player;
import org.bukkit.inventory.InventoryHolder;
import sh.aki.craftmcp.common.BlockLog;

import java.util.Locale;

/** Feeds CraftMCP's own block log, on servers without CoreProtect. */
final class BlockListener implements Listener {

    private volatile BlockLog log;

    void use(BlockLog blockLog) {
        log = blockLog;
    }

    @EventHandler(priority = EventPriority.MONITOR, ignoreCancelled = true)
    public void onBreak(BlockBreakEvent e) {
        record(e.getPlayer(), BlockLog.Action.BREAK, e.getBlock());
    }

    @EventHandler(priority = EventPriority.MONITOR, ignoreCancelled = true)
    public void onPlace(BlockPlaceEvent e) {
        record(e.getPlayer(), BlockLog.Action.PLACE, e.getBlockPlaced());
    }

    /** Clicks on containers, doors, gates, trapdoors, buttons and levers, as CoreProtect records them. */
    @EventHandler(priority = EventPriority.MONITOR)
    public void onUse(PlayerInteractEvent e) {
        Block b = e.getClickedBlock();
        if (e.getAction() != Action.RIGHT_CLICK_BLOCK || b == null || e.useInteractedBlock() == org.bukkit.event.Event.Result.DENY
                || (e.getPlayer().isSneaking() && e.getItem() != null)) {
            return;
        }
        if (b.getState(false) instanceof InventoryHolder || b.getBlockData() instanceof Openable
                || b.getBlockData() instanceof Switch) {
            record(e.getPlayer(), BlockLog.Action.USE, b);
        }
    }

    private void record(Player p, BlockLog.Action action, Block b) {
        BlockLog l = log;
        if (l != null) {
            l.record(p.getName(), action, b.getType().getKey().getKey().toLowerCase(Locale.ROOT), b.getWorld().getName(),
                    b.getX(), b.getY(), b.getZ());
        }
    }
}
