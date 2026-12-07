package sh.aki.craftmcp.mod.tools;

import com.google.gson.JsonObject;
import com.google.gson.Gson;
import net.minecraft.server.MinecraftServer;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.players.NameAndId;
import net.minecraft.server.players.PlayerList;
import net.minecraft.server.players.UserBanListEntry;
import net.minecraft.world.effect.MobEffectInstance;
import net.minecraft.world.level.storage.LevelResource;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;
import sh.aki.craftmcp.mod.Server;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.util.Date;
import java.util.Locale;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;

/** One player, online or not: when they played, whether they are an operator, whitelisted or banned, and more. */
public final class PlayerInfoTool extends SimpleTool {

    private final Server server;

    public PlayerInfoTool(Server server) {
        super("player_info", Level.READ, "Details of one player who is online or has played here: UUID, last time"
                + " on the server, play time, deaths, operator, whitelist and ban (reason, by whom, until when). If"
                + " online also dimension, position, game mode, health, food, level, effects and ping.",
                Schema.object().string("name", "The player's name (or UUID).", true).build());
        this.server = server;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String name = Schema.string(args, "name", "").trim();
        if (name.isEmpty()) {
            return CompletableFuture.completedFuture(ToolResult.error("name is empty"));
        }
        return server.supply(() -> {
            MinecraftServer s = server.get();
            PlayerList list = s.getPlayerList();
            ServerPlayer online = list.getPlayerByName(name);
            NameAndId who = online != null ? new NameAndId(online.getGameProfile()) : find(s, name).orElse(null);
            if (who == null) {
                return ToolResult.error("Nobody named " + name + " has played on this server.");
            }
            if (online == null) {
                online = list.getPlayer(who.id());
            }
            Path data = s.getWorldPath(LevelResource.PLAYER_DATA_DIR).resolve(who.id() + ".dat");
            if (online == null && !Files.exists(data)) {
                return ToolResult.error(who.name() + " has never played on this server.");
            }
            StringBuilder b = new StringBuilder();
            b.append(who.name()).append(" (").append(who.id()).append(")\n");
            b.append(online != null ? "Online now" : "Offline, last seen " + ago(lastModified(data))).append('\n');
            stats(s.getWorldPath(LevelResource.PLAYER_STATS_DIR).resolve(who.id() + ".json"), b);
            b.append("Operator: ").append(yes(list.isOp(who))).append(", whitelisted: ").append(yes(list.isWhiteListed(who)))
                    .append(list.isUsingWhitelist() ? "" : " (the whitelist is off)").append('\n');
            UserBanListEntry ban = list.getBans().get(who);
            if (ban != null) {
                b.append("Banned by ").append(ban.getSource()).append(" on ").append(date(ban.getCreated()))
                        .append(ban.getExpires() == null ? ", permanently" : ", until " + date(ban.getExpires()))
                        .append(": ").append(ban.getReason() == null ? "(no reason)" : ban.getReason()).append('\n');
            } else {
                b.append("Not banned\n");
            }
            if (online != null) {
                b.append(String.format(Locale.ROOT, "At %s %d %d %d, %s%n", online.level().dimension().identifier(),
                        online.getBlockX(), online.getBlockY(), online.getBlockZ(), online.gameMode().getName()));
                b.append(String.format(Locale.ROOT, "Health %.1f, food %d, level %d, %s%n", online.getHealth(),
                        online.getFoodData().getFoodLevel(), online.experienceLevel,
                        online.getAbilities().flying ? "flying" : "not flying"));
                if (!online.getActiveEffects().isEmpty()) {
                    b.append("Effects:");
                    for (MobEffectInstance e : online.getActiveEffects()) {
                        b.append(' ').append(e.getEffect().unwrapKey().map(k -> k.identifier().getPath()).orElse("?"))
                                .append(' ').append(e.getAmplifier() + 1)
                                .append(e.isInfiniteDuration() ? "" : " (" + e.getDuration() / 20 + " s)");
                    }
                    b.append('\n');
                }
                b.append("Ping ").append(online.connection.latency()).append(" ms\n");
            }
            return ToolResult.ok(b.toString().strip());
        });
    }

    private static Optional<NameAndId> find(MinecraftServer s, String name) {
        try {
            return s.services().nameToIdCache().get(UUID.fromString(name));
        } catch (IllegalArgumentException notUuid) {
            return s.services().nameToIdCache().get(name);
        }
    }

    /** Play time and deaths from the statistics file, which is kept for players who are offline too. */
    private static void stats(Path file, StringBuilder b) {
        try {
            JsonObject custom = new Gson().fromJson(Files.readString(file), JsonObject.class)
                    .getAsJsonObject("stats").getAsJsonObject("minecraft:custom");
            long ticks = custom.has("minecraft:play_time") ? custom.get("minecraft:play_time").getAsLong() : 0;
            long deaths = custom.has("minecraft:deaths") ? custom.get("minecraft:deaths").getAsLong() : 0;
            b.append(String.format(Locale.ROOT, "Play time: %.1f hours, deaths: %d%n", ticks / 72000.0, deaths));
        } catch (IOException | RuntimeException e) {
            // no statistics saved yet
        }
    }

    private static long lastModified(Path file) {
        try {
            return Files.getLastModifiedTime(file).toMillis();
        } catch (IOException e) {
            return 0;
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
