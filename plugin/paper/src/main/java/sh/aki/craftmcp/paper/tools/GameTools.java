package sh.aki.craftmcp.paper.tools;

import io.papermc.paper.ban.BanListType;
import com.google.gson.JsonObject;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.format.NamedTextColor;
import org.bukkit.Bukkit;
import org.bukkit.Difficulty;
import org.bukkit.GameRule;
import org.bukkit.Location;
import org.bukkit.Material;
import org.bukkit.OfflinePlayer;
import org.bukkit.World;
import org.bukkit.WorldBorder;
import org.bukkit.entity.Player;
import org.bukkit.inventory.ItemStack;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.common.ToolResult;

import java.time.Duration;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;

/**
 * Everyday things in the game as their own tools, so an approval says plainly what happens to whom: messages, items,
 * teleports, warnings, kicks and bans, and the time, weather, difficulty, game rules and world border.
 */
public final class GameTools {

    private final Plugin plugin;

    public GameTools(Plugin plugin) {
        this.plugin = plugin;
    }

    public List<Tool> tools() {
        return List.of(new Message(), new Give(), new Teleport(), new Moderate(), new WorldRule());
    }

    private static String source(CallContext context) {
        return "CraftMCP (" + (context == null ? "AI" : context.client()) + ")";
    }

    private static String required(JsonObject args, String name) {
        String v = Schema.string(args, name, "").strip();
        if (v.isEmpty()) {
            throw new IllegalArgumentException(name + " is empty");
        }
        return v;
    }

    /** Runs where the player is ticked (their region on Folia). */
    private CompletableFuture<ToolResult> onOnline(String name, java.util.function.Function<Player, ToolResult> work) {
        ToolResult gone = ToolResult.error(name + " is not online.");
        return BaseTool.onMain(plugin, () -> Bukkit.getPlayerExact(name)).thenCompose(p -> p == null
                ? CompletableFuture.completedFuture(gone)
                : sh.aki.craftmcp.paper.Tasks.on(plugin, p, () -> work.apply(p), () -> gone));
    }

    private void kick(Player p, Component why) {
        sh.aki.craftmcp.paper.Tasks.on(plugin, p, () -> {
            p.kick(why);
            return null;
        }, () -> null);
    }

    private final class Message extends BaseTool {
        Message() {
            super("message_players", Level.COMMAND, "Sends a chat message to every player, or to one player.",
                    Schema.object()
                            .string("text", "The message (plain text).", true)
                            .string("player", "Only this online player (default: everyone).", false)
                            .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String text = required(args, "text");
            if (text.length() > 500) {
                return CompletableFuture.completedFuture(ToolResult.error("text is longer than 500 characters"));
            }
            String player = Schema.string(args, "player", "").strip();
            Component c = Component.text(text);
            if (!player.isEmpty()) {
                return onOnline(player, p -> {
                    p.sendMessage(c);
                    return ToolResult.ok("Sent to " + p.getName() + ".");
                });
            }
            return onMain(plugin, () -> {
                Bukkit.broadcast(c);
                return ToolResult.ok("Sent to " + Bukkit.getOnlinePlayers().size() + " players online.");
            });
        }
    }

    private final class Give extends BaseTool {
        Give() {
            super("give_item", Level.COMMAND, "Gives an item to an online player; what doesn't fit is dropped at"
                    + " their feet.", Schema.object()
                    .string("player", "The online player.", true)
                    .string("item", "The item id, e.g. diamond or minecraft:oak_log.", true)
                    .integer("amount", "How many, 1 to 2304 (default 1).", false)
                    .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String player = required(args, "player");
            String id = required(args, "item");
            int amount = Schema.integer(args, "amount", 1);
            Material m = Material.matchMaterial(id);
            if (m == null || !m.isItem() || m.isAir()) {
                return CompletableFuture.completedFuture(ToolResult.error("There is no item " + id + "."));
            }
            if (amount < 1 || amount > 2304) {
                return CompletableFuture.completedFuture(ToolResult.error("amount must be 1 to 2304"));
            }
            return onOnline(player, p -> {
                int left = amount;
                int dropped = 0;
                while (left > 0) {
                    int n = Math.min(left, m.getMaxStackSize());
                    for (ItemStack rest : p.getInventory().addItem(new ItemStack(m, n)).values()) {
                        p.getWorld().dropItemNaturally(p.getLocation(), rest);
                        dropped += rest.getAmount();
                    }
                    left -= n;
                }
                plugin.getLogger().info(source(context) + " gave " + amount + " " + m.getKey() + " to " + p.getName());
                return ToolResult.ok("Gave " + amount + " " + m.getKey() + " to " + p.getName()
                        + (dropped > 0 ? "; " + dropped + " did not fit and were dropped at their feet" : "") + ".");
            });
        }
    }

    private final class Teleport extends BaseTool {
        Teleport() {
            super("teleport_player", Level.COMMAND, "Teleports an online player to another player or to"
                    + " coordinates.", Schema.object()
                    .string("player", "The online player to move.", true)
                    .string("to_player", "Move them to this online player.", false)
                    .integer("x", "Or to these coordinates: x.", false)
                    .integer("y", "y.", false)
                    .integer("z", "z.", false)
                    .string("world", "The world for the coordinates (default: the player's world).", false)
                    .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String player = required(args, "player");
            String target = Schema.string(args, "to_player", "").strip();
            boolean coords = args.has("x") && args.has("y") && args.has("z");
            if (target.isEmpty() == !coords) {
                return CompletableFuture.completedFuture(ToolResult.error("Give either to_player or x, y and z."));
            }
            String worldName = Schema.string(args, "world", "").strip();
            return BaseTool.onMain(plugin, () -> {
                Player p = Bukkit.getPlayerExact(player);
                if (p == null) {
                    return null;
                }
                if (!target.isEmpty()) {
                    Player t = Bukkit.getPlayerExact(target);
                    return t == null ? null : t.getLocation();
                }
                World w = worldName.isEmpty() ? p.getWorld() : Bukkit.getWorld(worldName);
                if (w == null) {
                    return null;
                }
                int y = Schema.integer(args, "y", 0);
                if (y < w.getMinHeight() || y > w.getMaxHeight() + 64) {
                    return null;
                }
                return new Location(w, Schema.integer(args, "x", 0) + 0.5, y, Schema.integer(args, "z", 0) + 0.5);
            }).thenCompose(to -> {
                if (to == null) {
                    return CompletableFuture.completedFuture(ToolResult.error("The player, the target, the world or"
                            + " the height is not valid (players must be online)."));
                }
                return onMain(plugin, () -> Bukkit.getPlayerExact(player)).thenCompose(p -> p == null
                        ? CompletableFuture.completedFuture(ToolResult.error(player + " is not online."))
                        : sh.aki.craftmcp.paper.Tasks.on(plugin, p, () -> p.teleportAsync(to),
                                () -> CompletableFuture.completedFuture(false)).thenCompose(f -> f).thenApply(ok -> {
                            plugin.getLogger().info(source(context) + " teleported " + p.getName() + " to " + where(to));
                            return ok ? ToolResult.ok("Teleported " + p.getName() + " to " + where(to) + ".")
                                    : ToolResult.error("The teleport was cancelled (by another plugin?).");
                        }));
            });
        }
    }

    private static String where(Location l) {
        return l.getWorld().getName() + " " + l.getBlockX() + " " + l.getBlockY() + " " + l.getBlockZ();
    }

    private final class Moderate extends BaseTool {
        Moderate() {
            super("moderate_player", Level.COMMAND, "Warns, kicks, bans (for a while or for good) or unbans a"
                    + " player. A warning is a red message to them; the others need approval.", Schema.object()
                    .string("player", "The player's name.", true)
                    .string("action", "warn, kick, ban or unban.", true)
                    .string("reason", "Shown to the player and kept with the ban.", false)
                    .integer("minutes", "For ban: how long (default: for good).", false)
                    .build());
        }

        @Override
        public Level level(JsonObject args) {
            return action(args).equals("warn") ? Level.COMMAND : Level.DANGEROUS;
        }

        private static String action(JsonObject args) {
            String a = required(args, "action").toLowerCase(Locale.ROOT);
            if (!List.of("warn", "kick", "ban", "unban").contains(a)) {
                throw new IllegalArgumentException("action must be warn, kick, ban or unban");
            }
            return a;
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String action = action(args);
            String name = required(args, "player");
            String reason = Schema.string(args, "reason", "").strip();
            int minutes = Schema.integer(args, "minutes", 0);
            if (minutes < 0) {
                return CompletableFuture.completedFuture(ToolResult.error("minutes must not be negative"));
            }
            return onMain(plugin, () -> {
                Player online = Bukkit.getPlayerExact(name);
                switch (action) {
                    case "warn" -> {
                        if (online == null) {
                            return ToolResult.error(name + " is not online.");
                        }
                        online.sendMessage(Component.text("Warning: " + (reason.isEmpty() ? "please follow the rules." : reason),
                                NamedTextColor.RED));
                        plugin.getLogger().info(source(context) + " warned " + online.getName() + ": " + reason);
                        return ToolResult.ok("Warned " + online.getName() + ".");
                    }
                    case "kick" -> {
                        if (online == null) {
                            return ToolResult.error(name + " is not online.");
                        }
                        kick(online, Component.text(reason.isEmpty() ? "Kicked" : reason));
                        plugin.getLogger().info(source(context) + " kicked " + online.getName() + ": " + reason);
                        return ToolResult.ok("Kicked " + online.getName() + ".");
                    }
                    default -> {
                        OfflinePlayer op = online != null ? online : Bukkit.getOfflinePlayerIfCached(name);
                        if (op == null) {
                            return ToolResult.error(name + " has never been on this server.");
                        }
                        if (action.equals("unban")) {
                            if (!op.isBanned()) {
                                return ToolResult.error(op.getName() + " is not banned.");
                            }
                            Bukkit.getBanList(BanListType.PROFILE).pardon(op.getPlayerProfile());
                            plugin.getLogger().info(source(context) + " unbanned " + op.getName());
                            return ToolResult.ok("Unbanned " + op.getName() + ".");
                        }
                        Duration d = minutes == 0 ? null : Duration.ofMinutes(minutes);
                        op.ban(reason.isEmpty() ? null : reason, d, source(context));
                        if (online != null) {
                            kick(online, Component.text(reason.isEmpty() ? "Banned" : reason));
                        }
                        plugin.getLogger().info(source(context) + " banned " + op.getName()
                                + (d == null ? "" : " for " + minutes + " min") + ": " + reason);
                        return ToolResult.ok("Banned " + op.getName() + (d == null ? " for good" : " for " + minutes
                                + " minutes") + (online != null ? " and kicked them" : "") + ".");
                    }
                }
            });
        }
    }

    private static final Map<String, Long> TIMES = Map.of("day", 1000L, "noon", 6000L, "sunset", 12000L,
            "night", 13000L, "midnight", 18000L, "sunrise", 23000L);

    private final class WorldRule extends BaseTool {
        WorldRule() {
            super("world_rule", Level.COMMAND, "Changes a world: the time and the weather (command level), or the"
                    + " difficulty, a game rule or the world border (dangerous, needs approval). See world_settings for"
                    + " the current values.", Schema.object()
                    .string("setting", "time, weather, difficulty, gamerule or border.", true)
                    .string("value", "time: day, noon, sunset, night, midnight, sunrise or ticks; weather: clear, rain"
                            + " or thunder; difficulty: peaceful, easy, normal or hard; gamerule: the new value;"
                            + " border: the size in blocks.", true)
                    .string("rule", "For gamerule: its name, e.g. keepInventory.", false)
                    .string("world", "The world (default: the main world).", false)
                    .integer("minutes", "For weather: how long it lasts (default: as the game decides).", false)
                    .integer("x", "For border: the new center, x.", false)
                    .integer("z", "For border: the new center, z.", false)
                    .build());
        }

        private static String setting(JsonObject args) {
            String s = required(args, "setting").toLowerCase(Locale.ROOT);
            if (!List.of("time", "weather", "difficulty", "gamerule", "border").contains(s)) {
                throw new IllegalArgumentException("setting must be time, weather, difficulty, gamerule or border");
            }
            return s;
        }

        @Override
        public Level level(JsonObject args) {
            String s = setting(args);
            return s.equals("time") || s.equals("weather") ? Level.COMMAND : Level.DANGEROUS;
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String setting = setting(args);
            String value = required(args, "value").toLowerCase(Locale.ROOT);
            String worldName = Schema.string(args, "world", "").strip();
            return onMain(plugin, () -> {
                World w = worldName.isEmpty() ? Bukkit.getWorlds().get(0) : Bukkit.getWorld(worldName);
                if (w == null) {
                    return ToolResult.error("There is no world named " + worldName + ".");
                }
                ToolResult r = change(w, setting, value, args);
                if (!r.error()) {
                    plugin.getLogger().info(source(context) + " " + r.text());
                }
                return r;
            });
        }

        private ToolResult change(World w, String setting, String value, JsonObject args) {
            switch (setting) {
                case "time" -> {
                    Long t = TIMES.get(value);
                    try {
                        t = t != null ? t : Long.parseLong(value);
                    } catch (NumberFormatException e) {
                        return ToolResult.error("time must be day, noon, sunset, night, midnight, sunrise or ticks");
                    }
                    w.setTime(Math.floorMod(t, 24000L));
                    return ToolResult.ok("Set the time of " + w.getName() + " to " + value + ".");
                }
                case "weather" -> {
                    int ticks = Math.max(0, Schema.integer(args, "minutes", 0)) * 1200;
                    switch (value) {
                        case "clear" -> {
                            w.setStorm(false);
                            w.setThundering(false);
                            if (ticks > 0) {
                                w.setClearWeatherDuration(ticks);
                            }
                        }
                        case "rain", "thunder" -> {
                            w.setStorm(true);
                            w.setThundering(value.equals("thunder"));
                            if (ticks > 0) {
                                w.setWeatherDuration(ticks);
                                w.setThunderDuration(ticks);
                            }
                        }
                        default -> {
                            return ToolResult.error("weather must be clear, rain or thunder");
                        }
                    }
                    return ToolResult.ok("Set the weather of " + w.getName() + " to " + value
                            + (ticks > 0 ? " for " + ticks / 1200 + " minutes" : "") + ".");
                }
                case "difficulty" -> {
                    Difficulty d;
                    try {
                        d = Difficulty.valueOf(value.toUpperCase(Locale.ROOT));
                    } catch (IllegalArgumentException e) {
                        return ToolResult.error("difficulty must be peaceful, easy, normal or hard");
                    }
                    w.setDifficulty(d);
                    return ToolResult.ok("Set the difficulty of " + w.getName() + " to " + value + ".");
                }
                case "gamerule" -> {
                    String name = Schema.string(args, "rule", "").strip();
                    GameRule<?> rule = rule(name);
                    if (rule == null) {
                        return ToolResult.error("There is no game rule " + name + ".");
                    }
                    return setRule(w, rule, value);
                }
                default -> {
                    double size;
                    try {
                        size = Double.parseDouble(value);
                    } catch (NumberFormatException e) {
                        return ToolResult.error("border must be a size in blocks");
                    }
                    if (size < 1 || size > 59_999_968) {
                        return ToolResult.error("border must be 1 to 59999968 blocks");
                    }
                    WorldBorder b = w.getWorldBorder();
                    if (args.has("x") && args.has("z")) {
                        b.setCenter(Schema.integer(args, "x", 0) + 0.5, Schema.integer(args, "z", 0) + 0.5);
                    }
                    b.setSize(size);
                    return ToolResult.ok(String.format(Locale.ROOT, "Set the world border of %s to %.0f blocks around"
                            + " %.0f %.0f.", w.getName(), size, b.getCenter().getX(), b.getCenter().getZ()));
                }
            }
        }

        /** A game rule by name, either spelling: keepInventory (before 1.21.11) or keep_inventory (after). */
        private static GameRule<?> rule(String name) {
            GameRule<?> exact = GameRule.getByName(name);
            if (exact != null) {
                return exact;
            }
            String want = name.replaceFirst("^minecraft:", "").replace("_", "").toLowerCase(Locale.ROOT);
            for (GameRule<?> r : GameRule.values()) {
                if (r.getName().replaceFirst("^minecraft:", "").replace("_", "").toLowerCase(Locale.ROOT).equals(want)) {
                    return r;
                }
            }
            return null;
        }

        @SuppressWarnings("unchecked")
        private ToolResult setRule(World w, GameRule<?> rule, String value) {
            if (rule.getType() == Boolean.class) {
                if (!value.equals("true") && !value.equals("false")) {
                    return ToolResult.error(rule.getName() + " is true or false");
                }
                w.setGameRule((GameRule<Boolean>) rule, Boolean.parseBoolean(value));
            } else {
                try {
                    w.setGameRule((GameRule<Integer>) rule, Integer.parseInt(value));
                } catch (NumberFormatException e) {
                    return ToolResult.error(rule.getName() + " is a number");
                }
            }
            return ToolResult.ok("Set " + rule.getName() + " in " + w.getName() + " to " + value + ".");
        }
    }
}
