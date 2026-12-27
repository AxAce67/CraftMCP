package sh.aki.craftmcp.mod;

import net.minecraft.resources.ResourceKey;

/** The names the game uses in commands. 1.21.11 and later. */
public final class Ids {

    private Ids() {
    }

    /** minecraft:the_nether */
    public static String id(ResourceKey<?> key) {
        return key.identifier().toString();
    }

    /** the_nether */
    public static String path(ResourceKey<?> key) {
        return key.identifier().getPath();
    }
}
