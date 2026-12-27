package sh.aki.craftmcp.mod;

import net.minecraft.SharedConstants;

/** The Minecraft version of the server. 1.21.6 and later. */
public final class GameVersion {

    private GameVersion() {
    }

    public static String gameVersion() {
        return SharedConstants.getCurrentVersion().name();
    }
}
