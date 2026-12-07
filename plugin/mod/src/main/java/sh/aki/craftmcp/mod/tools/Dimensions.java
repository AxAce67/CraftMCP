package sh.aki.craftmcp.mod.tools;

import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/** Dimension names as people and the AI write them: minecraft:the_nether, the_nether, nether, world_nether. */
public final class Dimensions {

    private Dimensions() {
    }

    /** The full id for a name, e.g. "nether" to "minecraft:the_nether". */
    public static String id(String name) {
        String n = name.trim().toLowerCase(Locale.ROOT);
        n = switch (n) {
            case "world", "overworld" -> "minecraft:overworld";
            case "nether", "the_nether", "world_nether" -> "minecraft:the_nether";
            case "end", "the_end", "world_the_end" -> "minecraft:the_end";
            default -> n;
        };
        return n.contains(":") ? n : "minecraft:" + n;
    }

    static boolean matches(ServerLevel level, String name) {
        return level.dimension().identifier().toString().equals(id(name));
    }

    static String names(MinecraftServer s) {
        List<String> out = new ArrayList<>();
        for (ServerLevel l : s.getAllLevels()) {
            out.add(l.dimension().identifier().toString());
        }
        return String.join(", ", out);
    }
}
