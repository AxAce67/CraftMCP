package sh.aki.craftmcp.mod;

import net.minecraft.commands.CommandSourceStack;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.permissions.Permissions;

/** What a player or the console may do with CraftMCP. 1.21.11 and later. */
public final class Rights {

    private Rights() {
    }

    /** Level 4: may manage CraftMCP. */
    public static boolean isOwner(CommandSourceStack s) {
        return s.permissions().hasPermission(Permissions.COMMANDS_OWNER);
    }

    /** Level 3: may approve. */
    public static boolean isAdmin(CommandSourceStack s) {
        return s.permissions().hasPermission(Permissions.COMMANDS_ADMIN);
    }

    public static boolean isAdmin(ServerPlayer p) {
        return p.permissions().hasPermission(Permissions.COMMANDS_ADMIN);
    }
}
