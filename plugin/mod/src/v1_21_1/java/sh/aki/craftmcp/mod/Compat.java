package sh.aki.craftmcp.mod;

import com.mojang.authlib.GameProfile;
import net.minecraft.SharedConstants;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.core.BlockPos;
import net.minecraft.network.chat.ClickEvent;
import net.minecraft.network.chat.Style;
import net.minecraft.resources.ResourceKey;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ChunkHolder;
import net.minecraft.server.level.ServerLevel;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.players.GameProfileCache;
import net.minecraft.server.players.PlayerList;
import net.minecraft.server.players.UserBanListEntry;
import net.minecraft.world.level.GameRules;
import net.minecraft.world.level.chunk.LevelChunk;
import sh.aki.craftmcp.mod.mixin.compat.ChunkMapAccess;

import java.util.Date;
import java.util.Map;
import java.util.Optional;
import java.util.TreeMap;
import java.util.UUID;
import java.util.function.Consumer;

/** What differs between Minecraft versions, for 1.21.1. The same class exists for each version family. */
public final class Compat {

    private Compat() {
    }

    public static String gameVersion() {
        return SharedConstants.getCurrentVersion().getName();
    }

    /** minecraft:the_nether */
    public static String id(ResourceKey<?> key) {
        return key.location().toString();
    }

    /** the_nether */
    public static String path(ResourceKey<?> key) {
        return key.location().getPath();
    }

    public static String name(ServerPlayer p) {
        return p.getGameProfile().getName();
    }

    public static Profile profile(ServerPlayer p) {
        return new Profile(p.getGameProfile().getName(), p.getGameProfile().getId());
    }

    public static String gameMode(ServerPlayer p) {
        return p.gameMode.getGameModeForPlayer().getName();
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

    public static Style runCommand(Style style, String command) {
        return style.withClickEvent(new ClickEvent(ClickEvent.Action.RUN_COMMAND, command));
    }

    public static Style openUrl(Style style, String url) {
        return style.withClickEvent(new ClickEvent(ClickEvent.Action.OPEN_URL, url));
    }

    public static void forEachTickingChunk(ServerLevel level, Consumer<LevelChunk> each) {
        for (ChunkHolder holder : ((ChunkMapAccess) level.getChunkSource().chunkMap).craftmcp$chunks()) {
            LevelChunk chunk = holder.getTickingChunk();
            if (chunk != null) {
                each.accept(chunk);
            }
        }
    }

    /** Every game rule by its name, as the gamerule command takes it. */
    public static Map<String, String> gameRules(ServerLevel level) {
        GameRules rules = level.getGameRules();
        Map<String, String> out = new TreeMap<>();
        GameRules.visitGameRuleTypes(new GameRules.GameRuleTypeVisitor() {
            @Override
            public <T extends GameRules.Value<T>> void visit(GameRules.Key<T> key, GameRules.Type<T> type) {
                out.put(key.getId(), rules.getRule(key).toString());
            }
        });
        return out;
    }

    /** The game rules that matter for lag, e.g. "randomTickSpeed 3, doMobSpawning true". */
    public static String lagRules(ServerLevel level) {
        GameRules rules = level.getGameRules();
        return "randomTickSpeed " + rules.getInt(GameRules.RULE_RANDOMTICKING) + ", doMobSpawning "
                + rules.getBoolean(GameRules.RULE_DOMOBSPAWNING) + ", maxEntityCramming " + rules.getInt(GameRules.RULE_MAX_ENTITY_CRAMMING);
    }

    public static BlockPos spawn(ServerLevel level) {
        return level.getSharedSpawnPos();
    }

    /** A player who has been on the server, by name or uuid. */
    public static Optional<Profile> lookup(MinecraftServer s, String nameOrId) {
        return gameProfile(s, nameOrId).map(g -> new Profile(g.getName(), g.getId()));
    }

    private static Optional<GameProfile> gameProfile(MinecraftServer s, String nameOrId) {
        GameProfileCache cache = s.getProfileCache();
        if (cache == null) {
            return Optional.empty();
        }
        try {
            return cache.get(UUID.fromString(nameOrId));
        } catch (IllegalArgumentException notUuid) {
            return cache.get(nameOrId);
        }
    }

    public static boolean isOp(PlayerList list, Profile p) {
        return list.isOp(new GameProfile(p.id(), p.name()));
    }

    public static boolean isWhiteListed(PlayerList list, Profile p) {
        return list.isWhiteListed(new GameProfile(p.id(), p.name()));
    }

    public static UserBanListEntry ban(PlayerList list, Profile p) {
        return list.getBans().get(new GameProfile(p.id(), p.name()));
    }

    /** Puts an end on an existing ban; false if there is no ban for that name. */
    public static boolean banUntil(MinecraftServer server, String name, Date end) {
        Optional<GameProfile> who = gameProfile(server, name);
        if (who.isEmpty()) {
            return false;
        }
        UserBanListEntry e = server.getPlayerList().getBans().get(who.get());
        if (e == null) {
            return false;
        }
        server.getPlayerList().getBans().add(new UserBanListEntry(who.get(), e.getCreated(), e.getSource(), end, e.getReason()));
        return true;
    }
}
