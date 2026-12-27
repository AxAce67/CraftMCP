package sh.aki.craftmcp.mod;

import net.minecraft.server.level.ServerLevel;

/** The full time of a dimension, days included. 26.1 and later: the clock of the dimension. */
public final class DayTime {

    private DayTime() {
    }

    public static long of(ServerLevel level) {
        return level.getDefaultClockTime();
    }
}
