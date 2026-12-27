package sh.aki.craftmcp.mod;

import net.minecraft.commands.CommandSourceStack;
import net.minecraft.server.level.ServerPlayer;

/** What a player or the console may do with CraftMCP. Before 1.21.11. */
public final class Rights {

    private Rights() {
    }

    /** Level 4: may manage CraftMCP. */
    public static boolean isOwner(CommandSourceStack s) {
        return s.hasPermission(4);
    }

    /** Level 3: may approve. */
    public static boolean isAdmin(CommandSourceStack s) {
        return s.hasPermission(3);
    }

    public static boolean isAdmin(ServerPlayer p) {
        return p.hasPermissions(3);
    }
}
