package sh.aki.craftmcp.mod.tools;

import sh.aki.craftmcp.mod.Ids;
import sh.aki.craftmcp.mod.People;
import com.google.gson.JsonObject;
import net.minecraft.core.component.DataComponents;
import net.minecraft.core.registries.BuiltInRegistries;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.world.Container;
import net.minecraft.world.item.ItemStack;
import net.minecraft.world.item.enchantment.ItemEnchantments;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;
import sh.aki.craftmcp.mod.Server;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/** What an online player carries and has in their ender chest. */
public final class InventoryTool extends SimpleTool {

    private final Server server;

    public InventoryTool(Server server) {
        super("player_inventory", Level.READ, "What an online player carries (inventory, armor, off hand) and has in"
                + " their ender chest, counted by item, with enchantments and custom names. Use it to check for stolen"
                + " or duplicated items.", Schema.object()
                .string("name", "The online player's name.", true)
                .build());
        this.server = server;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String name = Schema.string(args, "name", "").trim();
        return server.supply(() -> {
            ServerPlayer p = server.get().getPlayerList().getPlayerByName(name);
            if (p == null) {
                return ToolResult.error(name + " is not online. Inventories can only be read while the player is on.");
            }
            StringBuilder s = new StringBuilder();
            s.append("Inventory of ").append(People.name(p)).append(":\n");
            list(s, p.getInventory());
            s.append("Ender chest:\n");
            list(s, p.getEnderChestInventory());
            return ToolResult.ok(s.toString().strip());
        });
    }

    private static void list(StringBuilder s, Container items) {
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (int i = 0; i < items.getContainerSize(); i++) {
            ItemStack stack = items.getItem(i);
            if (!stack.isEmpty()) {
                counts.merge(describe(stack), stack.getCount(), Integer::sum);
            }
        }
        if (counts.isEmpty()) {
            s.append("  (empty)\n");
            return;
        }
        counts.forEach((k, v) -> s.append("  ").append(v).append(" x ").append(k).append('\n'));
    }

    private static String describe(ItemStack stack) {
        StringBuilder d = new StringBuilder(BuiltInRegistries.ITEM.getKey(stack.getItem()).getPath());
        Component custom = stack.get(DataComponents.CUSTOM_NAME);
        if (custom != null) {
            d.append(" \"").append(custom.getString()).append('"');
        }
        ItemEnchantments enchantments = stack.getOrDefault(DataComponents.ENCHANTMENTS, ItemEnchantments.EMPTY);
        if (!enchantments.isEmpty()) {
            d.append(" [");
            enchantments.entrySet().forEach(e -> d.append(e.getKey().unwrapKey().map(Ids::path).orElse("?"))
                    .append(' ').append(e.getIntValue()).append(", "));
            d.setLength(d.length() - 2);
            d.append(']');
        }
        return d.toString();
    }
}
