package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import io.papermc.paper.ban.BanListType;
import org.bukkit.BanEntry;
import org.bukkit.Bukkit;
import org.bukkit.Location;
import org.bukkit.OfflinePlayer;
import org.bukkit.Statistic;
import org.bukkit.ban.ProfileBanList;
import org.bukkit.entity.Player;
import org.bukkit.plugin.Plugin;
import org.bukkit.potion.PotionEffect;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;

/** One player, online or not: when they played, whether they are an operator, whitelisted or banned, and more. */
public final class PlayerInfoTool extends BaseTool {

    private final Plugin plugin;

    public PlayerInfoTool(Plugin plugin) {
        super("player_info", Level.READ, "Details of one player who is online or has played here: UUID, first and"
                + " last time on the server, play time, deaths, operator, whitelist and ban (reason, by whom, until"
                + " when). If online also world, position, game mode, health, food, level, effects, ping and client.",
                Schema.object().string("name", "The player's name (or UUID).", true).build());
        this.plugin = plugin;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String name = Schema.string(args, "name", "").trim();
        if (name.isEmpty()) {
            return CompletableFuture.completedFuture(ToolResult.error("name is empty"));
        }
        return onMain(plugin, () -> {
            OfflinePlayer p = find(name);
            if (p == null) {
                return ToolResult.error("Nobody named " + name + " has played on this server.");
            }
            StringBuilder s = new StringBuilder();
            s.append(p.getName()).append(" (").append(p.getUniqueId()).append(")\n");
            s.append(p.isOnline() ? "Online now" : "Offline, last seen " + ago(p.getLastSeen())).append('\n');
            s.append("First joined: ").append(date(p.getFirstPlayed())).append('\n');
            try {
                long ticks = p.getStatistic(Statistic.PLAY_ONE_MINUTE);
                s.append(String.format(Locale.ROOT, "Play time: %.1f hours, deaths: %d%n", ticks / 72000.0,
                        p.getStatistic(Statistic.DEATHS)));
            } catch (RuntimeException ignored) {
                // no statistics saved yet
            }
            s.append("Operator: ").append(yes(p.isOp())).append(", whitelisted: ").append(yes(p.isWhitelisted()))
                    .append(Bukkit.hasWhitelist() ? "" : " (the whitelist is off)").append('\n');
            ProfileBanList bans = Bukkit.getBanList(BanListType.PROFILE);
            BanEntry<?> ban = bans.getBanEntry(p.getPlayerProfile());
            if (ban != null) {
                s.append("Banned by ").append(ban.getSource()).append(" on ").append(date(ban.getCreated()))
                        .append(ban.getExpiration() == null ? ", permanently" : ", until " + date(ban.getExpiration()))
                        .append(": ").append(ban.getReason() == null ? "(no reason)" : ban.getReason()).append('\n');
            } else {
                s.append("Not banned\n");
            }
            Player online = p.getPlayer();
            if (online != null) {
                Location l = online.getLocation();
                s.append(String.format(Locale.ROOT, "At %s %d %d %d, %s%n", l.getWorld().getName(), l.getBlockX(),
                        l.getBlockY(), l.getBlockZ(), online.getGameMode().name().toLowerCase(Locale.ROOT)));
                s.append(String.format(Locale.ROOT, "Health %.1f, food %d, level %d, %s%n", online.getHealth(),
                        online.getFoodLevel(), online.getLevel(), online.isFlying() ? "flying" : "not flying"));
                if (!online.getActivePotionEffects().isEmpty()) {
                    s.append("Effects:");
                    for (PotionEffect e : online.getActivePotionEffects()) {
                        s.append(' ').append(e.getType().getKey().getKey()).append(' ').append(e.getAmplifier() + 1)
                                .append(e.isInfinite() ? "" : " (" + e.getDuration() / 20 + " s)");
                    }
                    s.append('\n');
                }
                String brand = online.getClientBrandName();
                s.append("Ping ").append(online.getPing()).append(" ms").append(brand == null ? "" : ", client " + brand)
                        .append('\n');
            }
            return ToolResult.ok(s.toString().strip());
        });
    }

    private static OfflinePlayer find(String name) {
        Player online = Bukkit.getPlayerExact(name);
        if (online != null) {
            return online;
        }
        try {
            OfflinePlayer p = Bukkit.getOfflinePlayer(java.util.UUID.fromString(name));
            return p.hasPlayedBefore() ? p : null;
        } catch (IllegalArgumentException notUuid) {
            OfflinePlayer p = Bukkit.getOfflinePlayerIfCached(name);
            return p != null && p.hasPlayedBefore() ? p : null;
        }
    }

    private static String yes(boolean b) {
        return b ? "yes" : "no";
    }

    private static String date(long millis) {
        return millis <= 0 ? "unknown" : Instant.ofEpochMilli(millis).toString().substring(0, 16).replace('T', ' ') + " UTC";
    }

    private static String date(Date d) {
        return d == null ? "unknown" : date(d.getTime());
    }

    private static String ago(long millis) {
        if (millis <= 0) {
            return "unknown";
        }
        Duration d = Duration.ofMillis(System.currentTimeMillis() - millis);
        String rel = d.toDays() > 0 ? d.toDays() + " days ago" : d.toHours() > 0 ? d.toHours() + " hours ago"
                : d.toMinutes() + " minutes ago";
        return date(millis) + " (" + rel + ")";
    }
}
