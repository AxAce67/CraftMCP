package sh.aki.craftmcp.mod;

import net.minecraft.commands.CommandSourceStack;
import net.minecraft.commands.Commands;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.permissions.PermissionCheck;
import net.minecraft.server.permissions.Permissions;

import java.util.function.Predicate;

/** What a player or the console may do with CraftMCP. 1.21.11 and later; commands of 26.4 take only the game's own checks. */
public final class Rights {

    private Rights() {
    }

    /** Level 4: may manage CraftMCP. */
    public static Predicate<CommandSourceStack> owner() {
        return Commands.hasPermission(new PermissionCheck.Require(Permissions.COMMANDS_OWNER));
    }

    /** Level 3: may approve. */
    public static Predicate<CommandSourceStack> admin() {
        return Commands.hasPermission(new PermissionCheck.Require(Permissions.COMMANDS_ADMIN));
    }

    public static boolean isAdmin(ServerPlayer p) {
        return p.permissions().hasPermission(Permissions.COMMANDS_ADMIN);
    }
}
