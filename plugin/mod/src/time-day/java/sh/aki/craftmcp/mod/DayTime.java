package sh.aki.craftmcp.mod;

import net.minecraft.server.level.ServerLevel;

/** The full time of a dimension, days included. Before 26.1. */
public final class DayTime {

    private DayTime() {
    }

    public static long of(ServerLevel level) {
        return level.getDayTime();
    }
}
