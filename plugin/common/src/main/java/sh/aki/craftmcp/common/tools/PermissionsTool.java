package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import net.luckperms.api.LuckPerms;
import net.luckperms.api.LuckPermsProvider;
import net.luckperms.api.model.group.Group;
import net.luckperms.api.model.user.User;
import net.luckperms.api.node.Node;
import net.luckperms.api.node.NodeType;
import net.luckperms.api.node.matcher.NodeMatcher;
import net.luckperms.api.node.types.InheritanceNode;
import net.luckperms.api.query.QueryOptions;
import net.luckperms.api.track.Track;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.util.ArrayList;
import java.util.Collection;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

/** Reads LuckPerms: groups, a group's permissions and members, a player's groups and permissions. Changes nothing. */
public final class PermissionsTool extends SimpleTool {

    private static final int MAX_NODES = 150;
    private static final int MAX_MEMBERS = 50;

    public PermissionsTool() {
        super("permissions", Level.READ, "Reads LuckPerms without changing anything. Without arguments: the groups"
                + " (weight, parents, members) and tracks. With group: its permissions, parents, prefix and members."
                + " With player: their groups, own permissions, prefix, and with permission whether they have it"
                + " (and from where). Changes go through run_command \"lp ...\" (needs approval).", Schema.object()
                .string("group", "A group's name.", false)
                .string("player", "A player's name or UUID.", false)
                .string("permission", "With player: check this permission, e.g. \"essentials.fly\".", false)
                .build());
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String group = Schema.string(args, "group", "").trim();
        String player = Schema.string(args, "player", "").trim();
        String permission = Schema.string(args, "permission", "").trim();
        return offMain(() -> {
            LuckPerms lp;
            try {
                lp = LuckPermsProvider.get();
            } catch (IllegalStateException | NoClassDefFoundError e) {
                return ToolResult.error("LuckPerms is not running.");
            }
            if (!player.isEmpty()) {
                return player(lp, player, permission);
            }
            if (!group.isEmpty()) {
                return group(lp, group);
            }
            return overview(lp);
        });
    }

    private static ToolResult overview(LuckPerms lp) {
        lp.getGroupManager().loadAllGroups().join();
        lp.getTrackManager().loadAllTracks().join();
        List<Group> groups = new ArrayList<>(lp.getGroupManager().getLoadedGroups());
        groups.sort(Comparator.comparingInt((Group g) -> g.getWeight().orElse(0)).reversed()
                .thenComparing(Group::getName));
        StringBuilder s = new StringBuilder("Groups (").append(groups.size()).append("), highest weight first:\n");
        for (Group g : groups) {
            int members = members(lp, g.getName()).size();
            List<String> parents = g.getNodes(NodeType.INHERITANCE).stream().map(InheritanceNode::getGroupName).toList();
            s.append("  ").append(g.getName())
                    .append(g.getDisplayName() == null ? "" : " (" + g.getDisplayName() + ")")
                    .append(", weight ").append(g.getWeight().orElse(0))
                    .append(parents.isEmpty() ? "" : ", inherits " + String.join(", ", parents))
                    .append(", ").append(g.getNodes(NodeType.PERMISSION).size()).append(" permissions, ")
                    .append(members).append(members == 1 ? " member\n" : " members\n");
        }
        Collection<Track> tracks = lp.getTrackManager().getLoadedTracks();
        if (!tracks.isEmpty()) {
            s.append("Tracks:\n");
            tracks.forEach(t -> s.append("  ").append(t.getName()).append(": ").append(String.join(" > ", t.getGroups()))
                    .append('\n'));
        }
        return ToolResult.ok(s.toString().strip());
    }

    private static ToolResult group(LuckPerms lp, String name) {
        Group g = lp.getGroupManager().loadGroup(name.toLowerCase(Locale.ROOT)).join().orElse(null);
        if (g == null) {
            return ToolResult.error("There is no group " + name + ".");
        }
        StringBuilder s = new StringBuilder("Group ").append(g.getName()).append(", weight ")
                .append(g.getWeight().orElse(0)).append('\n');
        String prefix = g.getCachedData().getMetaData().getPrefix();
        if (prefix != null) {
            s.append("Prefix: ").append(prefix).append('\n');
        }
        nodes(s, g.getNodes());
        Map<UUID, Collection<InheritanceNode>> members = members(lp, g.getName());
        s.append("Members (").append(members.size()).append(")");
        if (!members.isEmpty()) {
            List<String> names = new ArrayList<>();
            members.keySet().stream().limit(MAX_MEMBERS).forEach(id -> {
                User u = lp.getUserManager().loadUser(id).join();
                names.add(u.getUsername() == null ? id.toString() : u.getUsername());
            });
            names.sort(String.CASE_INSENSITIVE_ORDER);
            s.append(": ").append(String.join(", ", names)).append(members.size() > MAX_MEMBERS ? ", ..." : "");
        }
        return ToolResult.ok(s.toString());
    }

    private static ToolResult player(LuckPerms lp, String name, String permission) {
        UUID id;
        try {
            id = UUID.fromString(name);
        } catch (IllegalArgumentException notUuid) {
            id = lp.getUserManager().lookupUniqueId(name).join();
        }
        if (id == null) {
            return ToolResult.error("LuckPerms does not know " + name + ".");
        }
        User u = lp.getUserManager().loadUser(id).join();
        StringBuilder s = new StringBuilder(u.getUsername() == null ? name : u.getUsername()).append(" (").append(id)
                .append(")\nPrimary group: ").append(u.getPrimaryGroup()).append('\n');
        List<String> groups = u.getInheritedGroups(QueryOptions.nonContextual()).stream().map(Group::getName).toList();
        s.append("All groups (with inherited): ").append(String.join(", ", groups)).append('\n');
        String prefix = u.getCachedData().getMetaData().getPrefix();
        if (prefix != null) {
            s.append("Prefix: ").append(prefix).append('\n');
        }
        List<Node> own = u.getNodes().stream().filter(n -> n.getType() != NodeType.INHERITANCE).toList();
        if (own.isEmpty()) {
            s.append("No permissions of their own (only from groups).\n");
        } else {
            nodes(s, own);
        }
        if (!permission.isEmpty()) {
            var result = u.getCachedData().getPermissionData().queryPermission(permission);
            s.append("Has ").append(permission).append(": ").append(result.result().name().toLowerCase(Locale.ROOT));
            if (result.node() != null) {
                s.append(" (from ").append(result.node().getKey())
                        .append(result.node().getContexts().isEmpty() ? "" : " in " + result.node().getContexts())
                        .append(')');
            }
            s.append(" - undefined means the server's default (usually only operators)\n");
        }
        return ToolResult.ok(s.toString().strip());
    }

    private static Map<UUID, Collection<InheritanceNode>> members(LuckPerms lp, String group) {
        return lp.getUserManager().searchAll(NodeMatcher.key(InheritanceNode.builder(group).build())).join();
    }

    private static void nodes(StringBuilder s, Collection<? extends Node> nodes) {
        List<Node> sorted = new ArrayList<>(nodes);
        sorted.sort(Comparator.comparing(Node::getKey));
        s.append("Permissions and settings (").append(sorted.size()).append("):\n");
        for (Node n : sorted.subList(0, Math.min(MAX_NODES, sorted.size()))) {
            s.append("  ").append(n.getValue() ? "" : "-").append(n.getKey())
                    .append(n.getContexts().isEmpty() ? "" : " " + n.getContexts())
                    .append(n.hasExpiry() ? " until " + n.getExpiry() : "").append('\n');
        }
        if (sorted.size() > MAX_NODES) {
            s.append("  ...\n");
        }
    }
}
