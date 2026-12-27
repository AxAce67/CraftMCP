package sh.aki.craftmcp.mod;

import com.mojang.authlib.GameProfile;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.players.GameProfileCache;
import net.minecraft.server.players.PlayerList;
import net.minecraft.server.players.UserBanListEntry;

import java.util.Date;
import java.util.Optional;
import java.util.UUID;

/** Players by name and id, and the lists of the server. Before 1.21.9. */
public final class People {

    private People() {
    }

    public static String name(ServerPlayer p) {
        return p.getGameProfile().getName();
    }

    public static Profile profile(ServerPlayer p) {
        return new Profile(p.getGameProfile().getName(), p.getGameProfile().getId());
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
