package sh.aki.craftmcp.mod;

import net.minecraft.SharedConstants;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.ClickEvent;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.permissions.Permissions;
import net.minecraft.server.players.NameAndId;
import net.minecraft.server.players.PlayerList;
import net.minecraft.server.players.UserBanListEntry;
import net.minecraft.world.level.chunk.LevelChunk;
import sh.aki.craftmcp.mod.mixin.compat.ChunkMapAccess;
import net.minecraft.world.level.gamerules.GameRule;
import net.minecraft.world.level.gamerules.GameRules;

import java.net.URI;
import java.util.Comparator;
import java.util.Date;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.Consumer;

/** What differs between Minecraft versions, for 26.x. The same class exists for each version family. */
public final class Compat {

    private Compat() {
    }

    public static String gameVersion() {
        return SharedConstants.getCurrentVersion().name();
    }

    /** minecraft:the_nether */
    public static String id(ResourceKey<?> key) {
        return key.identifier().toString();
    }

    /** the_nether */
    public static String path(ResourceKey<?> key) {
        return key.identifier().getPath();
    }

    public static String name(ServerPlayer p) {
        return p.getGameProfile().name();
    }

    public static Profile profile(ServerPlayer p) {
        return new Profile(p.getGameProfile().name(), p.getGameProfile().id());
    }

    public static String gameMode(ServerPlayer p) {
        return p.gameMode().getName();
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

    public static Style runCommand(Style style, String command) {
        return style.withClickEvent(new ClickEvent.RunCommand(command));
    }

    public static Style openUrl(Style style, String url) {
        try {
            return style.withClickEvent(new ClickEvent.OpenUrl(URI.create(url)));
        } catch (IllegalArgumentException notALink) {
            return style;
        }
    }

    public static void forEachTickingChunk(ServerLevel level, Consumer<LevelChunk> each) {
        ((ChunkMapAccess) level.getChunkSource().chunkMap).craftmcp$forEachTickingChunk(each);
    }

    /** Every game rule by its name, as the gamerule command takes it. */
    public static Map<String, String> gameRules(ServerLevel level) {
        GameRules rules = level.getGameRules();
        Map<String, String> out = new LinkedHashMap<>();
        rules.availableRules().sorted(Comparator.comparing(GameRule::id)).forEach(r -> out.put(r.id(), rules.getAsString(r)));
        return out;
    }

    /** The game rules that matter for lag, e.g. "random_tick_speed 3, spawn_mobs true". */
    public static String lagRules(ServerLevel level) {
        GameRules rules = level.getGameRules();
        return "random_tick_speed " + rules.get(GameRules.RANDOM_TICK_SPEED) + ", spawn_mobs " + rules.get(GameRules.SPAWN_MOBS)
                + ", max_entity_cramming " + rules.get(GameRules.MAX_ENTITY_CRAMMING);
    }

    public static BlockPos spawn(ServerLevel level) {
        return level.getRespawnData().pos();
    }

    /** A player who has been on the server, by name or uuid. */
    public static Optional<Profile> lookup(MinecraftServer s, String nameOrId) {
        Optional<NameAndId> found;
        try {
            found = s.services().nameToIdCache().get(UUID.fromString(nameOrId));
        } catch (IllegalArgumentException notUuid) {
            found = s.services().nameToIdCache().get(nameOrId);
        }
        return found.map(n -> new Profile(n.name(), n.id()));
    }

    public static boolean isOp(PlayerList list, Profile p) {
        return list.isOp(new NameAndId(p.id(), p.name()));
    }

    public static boolean isWhiteListed(PlayerList list, Profile p) {
        return list.isWhiteListed(new NameAndId(p.id(), p.name()));
    }

    public static UserBanListEntry ban(PlayerList list, Profile p) {
        return list.getBans().get(new NameAndId(p.id(), p.name()));
    }

    /** Puts an end on an existing ban; false if there is no ban for that name. */
    public static boolean banUntil(MinecraftServer server, String name, Date end) {
        PlayerList list = server.getPlayerList();
        for (UserBanListEntry e : java.util.List.copyOf(list.getBans().getEntries())) {
            if (e.getUser() != null && name.equalsIgnoreCase(e.getUser().name())) {
                list.getBans().add(new UserBanListEntry(e.getUser(), e.getCreated(), e.getSource(), end, e.getReason()));
                return true;
            }
        }
        return false;
    }
}
