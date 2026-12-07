package sh.aki.craftmcp.paper.tools;

import com.destroystokyo.paper.profile.PlayerProfile;
import com.google.gson.JsonObject;
import io.papermc.paper.ban.BanListType;
import org.bukkit.BanEntry;
import org.bukkit.Bukkit;
import org.bukkit.OfflinePlayer;
import org.bukkit.ban.IpBanList;
import org.bukkit.ban.ProfileBanList;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.concurrent.CompletableFuture;

/** Who may join and who is in charge: the whitelist, operators and bans. */
public final class AccessListsTool extends BaseTool {

    private static final int MAX = 200;

    private final Plugin plugin;

    public AccessListsTool(Plugin plugin) {
        super("access_lists", Level.READ, "Who may join and who is in charge: whether the whitelist is on and who is"
                + " on it, the operators, the banned players with reason, source and expiry, and how many IP bans"
                + " there are. Changing them is done with run_command (whitelist, op, ban, pardon).",
                Schema.object().build());
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        return onMain(plugin, () -> {
            StringBuilder s = new StringBuilder();
            s.append("Whitelist: ").append(Bukkit.hasWhitelist() ? "on" : "off")
                    .append(Bukkit.hasWhitelist() && Bukkit.isWhitelistEnforced() ? " (enforced: players not on it are kicked)" : "")
                    .append('\n');
            names(s, "On the whitelist", Bukkit.getWhitelistedPlayers().stream().map(OfflinePlayer::getName).toList());
            names(s, "Operators", Bukkit.getOperators().stream().map(OfflinePlayer::getName).toList());
            ProfileBanList bans = Bukkit.getBanList(BanListType.PROFILE);
            List<BanEntry<?>> entries = bans.getEntries().stream().<BanEntry<?>>map(b -> b)
                    .sorted(Comparator.comparing(BanEntry::getCreated, Comparator.nullsLast(Comparator.reverseOrder())))
                    .toList();
            s.append("Banned players (").append(entries.size()).append(")").append(entries.isEmpty() ? "" : ", newest first:")
                    .append('\n');
            for (BanEntry<?> b : entries.subList(0, Math.min(MAX, entries.size()))) {
                s.append("  ").append(b.getBanTarget() instanceof PlayerProfile pp ? pp.getName() : String.valueOf(b.getBanTarget())).append(": ")
                        .append(b.getReason() == null ? "(no reason)" : b.getReason())
                        .append(" - by ").append(b.getSource())
                        .append(b.getCreated() == null ? "" : ", " + day(b.getCreated().toInstant()))
                        .append(b.getExpiration() == null ? ", permanent" : ", until " + day(b.getExpiration().toInstant()))
                        .append('\n');
            }
            IpBanList ips = Bukkit.getBanList(BanListType.IP);
            s.append("IP bans: ").append(ips.getEntries().size());
            return ToolResult.ok(s.toString().strip());
        });
    }

    private static void names(StringBuilder s, String title, List<String> names) {
        List<String> sorted = names.stream().filter(Objects::nonNull).sorted(String.CASE_INSENSITIVE_ORDER).toList();
        s.append(title).append(" (").append(sorted.size()).append(")");
        if (!sorted.isEmpty()) {
            s.append(": ").append(String.join(", ", sorted.subList(0, Math.min(MAX, sorted.size()))));
            if (sorted.size() > MAX) {
                s.append(", ...");
            }
        }
        s.append('\n');
    }

    private static String day(Instant i) {
        return i.toString().substring(0, 10);
    }
}
