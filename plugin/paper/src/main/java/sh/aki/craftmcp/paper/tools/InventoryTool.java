package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import org.bukkit.Bukkit;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemStack;
import org.bukkit.inventory.meta.ItemMeta;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/** What an online player carries and has in their ender chest, to check for stolen or duplicated items. */
public final class InventoryTool extends BaseTool {

    private final Plugin plugin;

    public InventoryTool(Plugin plugin) {
        super("player_inventory", Level.READ, "What an online player carries (inventory, armor, off hand) and has in"
                + " their ender chest, counted by item, with enchantments and custom names. Use it to check for stolen"
                + " or duplicated items.", Schema.object()
                .string("name", "The online player's name.", true)
                .build());
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String name = Schema.string(args, "name", "").trim();
        ToolResult offline = ToolResult.error(name + " is not online. Inventories can only be read while the player is on.");
        return onMain(plugin, () -> Bukkit.getPlayerExact(name)).thenCompose(p -> p == null
                ? CompletableFuture.completedFuture(offline)
                : sh.aki.craftmcp.paper.Tasks.on(plugin, p, () -> read(p), () -> offline));
    }

    private static ToolResult read(Player p) {
        StringBuilder s = new StringBuilder();
        s.append("Inventory of ").append(p.getName()).append(":\n");
        list(s, p.getInventory().getContents());
        s.append("Ender chest:\n");
        list(s, p.getEnderChest().getContents());
        return ToolResult.ok(s.toString().strip());
    }

    private static void list(StringBuilder s, ItemStack[] items) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (ItemStack i : items) {
            if (i == null || i.getType().isAir()) {
                continue;
            }
            counts.merge(describe(i), i.getAmount(), Integer::sum);
        }
        if (counts.isEmpty()) {
            s.append("  (empty)\n");
            return;
        }
        counts.forEach((k, v) -> s.append("  ").append(v).append(" x ").append(k).append('\n'));
    }

    private static String describe(ItemStack i) {
        StringBuilder d = new StringBuilder(i.getType().getKey().getKey());
        ItemMeta meta = i.getItemMeta();
        if (meta != null) {
            if (meta.hasDisplayName() && meta.displayName() != null) {
                d.append(" \"").append(net.kyori.adventure.text.serializer.plain.PlainTextComponentSerializer.plainText()
                        .serialize(meta.displayName())).append('"');
            }
            if (!meta.getEnchants().isEmpty()) {
                d.append(" [");
                meta.getEnchants().forEach((e, l) -> d.append(e.getKey().getKey()).append(' ').append(l).append(", "));
                d.setLength(d.length() - 2);
                d.append(']');
            }
        }
        return d.toString();
    }
}
