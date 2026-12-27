package sh.aki.craftmcp.mod;

import net.minecraft.resources.ResourceKey;

/** The names the game uses in commands. Before 1.21.11. */
public final class Ids {

    private Ids() {
    }

    /** minecraft:the_nether */
    public static String id(ResourceKey<?> key) {
        return key.location().toString();
    }

    /** the_nether */
    public static String path(ResourceKey<?> key) {
        return key.location().getPath();
    }
}
