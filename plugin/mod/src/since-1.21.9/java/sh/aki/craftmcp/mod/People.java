package sh.aki.craftmcp.mod;

import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.players.NameAndId;
import net.minecraft.server.players.PlayerList;
import net.minecraft.server.players.UserBanListEntry;

import java.util.Date;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

/** Players by name and id, and the lists of the server. 1.21.9 and later. */
public final class People {

    private People() {
    }

    public static String name(ServerPlayer p) {
        return p.getGameProfile().name();
    }

    public static Profile profile(ServerPlayer p) {
        return new Profile(p.getGameProfile().name(), p.getGameProfile().id());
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
        for (UserBanListEntry e : List.copyOf(list.getBans().getEntries())) {
            if (e.getUser() != null && name.equalsIgnoreCase(e.getUser().name())) {
                list.getBans().add(new UserBanListEntry(e.getUser(), e.getCreated(), e.getSource(), end, e.getReason()));
                return true;
            }
        }
        return false;
    }
}
