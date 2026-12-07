package sh.aki.craftmcp.mod.tools;

import com.google.gson.JsonObject;
import net.minecraft.ChatFormatting;
import net.minecraft.network.chat.Component;
import net.minecraft.server.level.ServerPlayer;
import net.minecraft.server.players.UserBanList;
import net.minecraft.server.players.UserBanListEntry;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.util.Date;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.logging.Logger;
import java.util.regex.Pattern;

/**
 * In-game actions. They run the vanilla commands, built from checked arguments, so they behave as an admin typing
 * them would, across Minecraft versions.
 */
public final class GameTools {

    private static final Pattern PLAYER = Pattern.compile("[A-Za-z0-9_]{1,16}");
    private static final Pattern ID = Pattern.compile("[a-z0-9_.-]+(:[a-z0-9_./-]+)?");
    private static final Map<String, String> TIMES = Map.of("day", "1000", "noon", "6000", "sunset", "12000",
            "night", "13000", "midnight", "18000", "sunrise", "23000");

    private final Console console;
    private final Logger log;

    public GameTools(Console console, Logger log) {
        this.console = console;
        this.log = log;
    }

    public List<Tool> tools() {
        return List.of(new Message(), new Give(), new Teleport(), new Moderate(), new WorldRule());
    }

    private static String player(JsonObject args, String key) {
        String p = Schema.string(args, key, "").strip();
        if (!PLAYER.matcher(p).matches()) {
            throw new IllegalArgumentException(key + " is not a player name");
        }
        return p;
    }

    private static String dimension(JsonObject args) {
        String w = Schema.string(args, "world", "").strip().toLowerCase(Locale.ROOT);
        if (w.isEmpty()) {
            return "";
        }
        w = switch (w) {
            case "world", "overworld" -> "minecraft:overworld";
            case "nether", "the_nether", "world_nether" -> "minecraft:the_nether";
            case "end", "the_end", "world_the_end" -> "minecraft:the_end";
            default -> w;
        };
        if (!ID.matcher(w).matches()) {
            throw new IllegalArgumentException("world is not a dimension id");
        }
        return w;
    }

    private static String in(String dimension, String command) {
        return dimension.isEmpty() ? command : "execute in " + dimension + " run " + command;
    }

    private CompletableFuture<ToolResult> run(String command, CallContext context) {
        log.info("AI (" + (context == null ? "?" : context.client()) + "): " + command);
        return console.run(command, 0).handle((ran, e) -> {
            if (e != null) {
                return ToolResult.error("Failed: " + e.getMessage());
            }
            String text = ran.text().isBlank() ? (ran.ok() ? "Done." : "It did not work.") : ran.text();
            return ran.ok() ? ToolResult.ok(text) : ToolResult.error(text);
        });
    }

    private final class Message extends SimpleTool {
        Message() {
            super("message_players", Level.COMMAND, "Sends a message to everyone online, or to one player.",
                    Schema.object()
                            .string("text", "The message (up to 500 characters).", true)
                            .string("player", "Only to this online player.", false)
                            .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String text = Schema.string(args, "text", "");
            if (text.isBlank() || text.length() > 500) {
                return CompletableFuture.completedFuture(ToolResult.error("text must be 1 to 500 characters"));
            }
            String to = Schema.string(args, "player", "").strip();
            return console.server().supply(() -> {
                var list = console.server().get().getPlayerList();
                if (!to.isEmpty()) {
                    ServerPlayer p = list.getPlayerByName(to);
                    if (p == null) {
                        return ToolResult.error(to + " is not online.");
                    }
                    p.sendSystemMessage(Component.literal(text));
                    return ToolResult.ok("Sent to " + p.getGameProfile().name() + ".");
                }
                list.broadcastSystemMessage(Component.literal(text), false);
                return ToolResult.ok("Sent to " + list.getPlayerCount() + " players online.");
            });
        }
    }

    private final class Give extends SimpleTool {
        Give() {
            super("give_item", Level.COMMAND, "Gives an item to an online player.", Schema.object()
                    .string("player", "The online player.", true)
                    .string("item", "The item id, e.g. diamond or minecraft:oak_log.", true)
                    .integer("amount", "How many, 1 to 2304 (default 1).", false)
                    .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String item = Schema.string(args, "item", "").strip().toLowerCase(Locale.ROOT);
            int amount = Schema.integer(args, "amount", 1);
            if (!ID.matcher(item).matches()) {
                return CompletableFuture.completedFuture(ToolResult.error("There is no item " + item + "."));
            }
            if (amount < 1 || amount > 2304) {
                return CompletableFuture.completedFuture(ToolResult.error("amount must be 1 to 2304"));
            }
            return run("give " + player(args, "player") + " " + item + " " + amount, context);
        }
    }

    private final class Teleport extends SimpleTool {
        Teleport() {
            super("teleport_player", Level.COMMAND, "Teleports an online player to another player or to"
                    + " coordinates.", Schema.object()
                    .string("player", "The online player to move.", true)
                    .string("to_player", "Move them to this online player.", false)
                    .integer("x", "Or to these coordinates: x.", false)
                    .integer("y", "y.", false)
                    .integer("z", "z.", false)
                    .string("world", "The dimension for the coordinates, e.g. overworld, the_nether, the_end"
                            + " (default: the player's).", false)
                    .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String who = player(args, "player");
            boolean coords = args.has("x") && args.has("y") && args.has("z");
            boolean target = args.has("to_player");
            if (coords == target) {
                return CompletableFuture.completedFuture(ToolResult.error("Give either to_player or x, y and z."));
            }
            if (target) {
                return run("tp " + who + " " + player(args, "to_player"), context);
            }
            String where = Schema.integer(args, "x", 0) + " " + Schema.integer(args, "y", 0) + " " + Schema.integer(args, "z", 0);
            String dim = dimension(args);
            return run(dim.isEmpty() ? "tp " + who + " " + where : "execute in " + dim + " run tp " + who + " " + where, context);
        }
    }

    private final class Moderate extends SimpleTool {
        Moderate() {
            super("moderate_player", Level.COMMAND, "Warns, kicks, bans or unbans a player. A warning is a red"
                    + " message to them; the others need approval.", Schema.object()
                    .string("player", "The player's name.", true)
                    .string("action", "warn, kick, ban or unban.", true)
                    .string("reason", "Shown to the player and kept with the ban.", false)
                    .integer("minutes", "For ban: how long (default: for good).", false)
                    .build());
        }

        private static String action(JsonObject args) {
            String a = Schema.string(args, "action", "").strip().toLowerCase(Locale.ROOT);
            if (!List.of("warn", "kick", "ban", "unban").contains(a)) {
                throw new IllegalArgumentException("action must be warn, kick, ban or unban");
            }
            return a;
        }

        @Override
        public Level level(JsonObject args) {
            return action(args).equals("warn") ? Level.COMMAND : Level.DANGEROUS;
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String name = player(args, "player");
            String reason = Schema.string(args, "reason", "").replaceAll("[\\r\\n]", " ").strip();
            if (reason.length() > 200) {
                return CompletableFuture.completedFuture(ToolResult.error("reason is longer than 200 characters"));
            }
            int minutes = Schema.integer(args, "minutes", 0);
            if (minutes < 0) {
                return CompletableFuture.completedFuture(ToolResult.error("minutes must be 0 or more"));
            }
            return switch (action(args)) {
                case "warn" -> console.server().supply(() -> {
                    ServerPlayer p = console.server().get().getPlayerList().getPlayerByName(name);
                    if (p == null) {
                        return ToolResult.error(name + " is not online.");
                    }
                    p.sendSystemMessage(Component.literal("Warning: " + (reason.isEmpty() ? "please follow the rules." : reason))
                            .withStyle(ChatFormatting.RED));
                    log.info("AI (" + (context == null ? "?" : context.client()) + ") warned " + name + ": " + reason);
                    return ToolResult.ok("Warned " + name + ".");
                });
                case "kick" -> run(("kick " + name + " " + reason).strip(), context);
                case "ban" -> minutes == 0 ? run(("ban " + name + " " + reason).strip(), context)
                        : run(("ban " + name + " " + reason).strip(), context).thenCompose(r -> r.error() ? CompletableFuture.completedFuture(r)
                        : console.server().supply(() -> until(name, minutes, r)));
                default -> run("pardon " + name, context);
            };
        }
    }

    /** The vanilla ban command bans for good; this puts an end on the ban it just made. */
    private ToolResult until(String name, int minutes, ToolResult banned) {
        UserBanList bans = console.server().get().getPlayerList().getBans();
        for (UserBanListEntry e : List.copyOf(bans.getEntries())) {
            if (e.getUser() != null && name.equalsIgnoreCase(e.getUser().name())) {
                Date end = new Date(System.currentTimeMillis() + minutes * 60_000L);
                bans.add(new UserBanListEntry(e.getUser(), e.getCreated(), e.getSource(), end, e.getReason()));
                return ToolResult.ok(banned.text() + "\nThe ban ends in " + minutes + " minutes ("
                        + end.toInstant().toString().substring(0, 16).replace('T', ' ') + " UTC).");
            }
        }
        return ToolResult.error(banned.text() + "\nCould not find the ban to set its end; it is for good. Unban by hand.");
    }

    private final class WorldRule extends SimpleTool {
        WorldRule() {
            super("world_rule", Level.COMMAND, "Changes a world: the time and the weather (command level), or the"
                    + " difficulty, a game rule or the world border (dangerous, needs approval).", Schema.object()
                    .string("setting", "time, weather, difficulty, gamerule or border.", true)
                    .string("value", "time: day, noon, sunset, night, midnight, sunrise or ticks; weather: clear, rain"
                            + " or thunder; difficulty: peaceful, easy, normal or hard; gamerule: the new value;"
                            + " border: the size in blocks.", true)
                    .string("rule", "For gamerule: its name, e.g. keep_inventory.", false)
                    .string("world", "For time and border: the dimension (default: the overworld).", false)
                    .integer("minutes", "For weather: how long it lasts (default: as the game decides).", false)
                    .build());
        }

        private static String setting(JsonObject args) {
            String s = Schema.string(args, "setting", "").strip().toLowerCase(Locale.ROOT);
            if (!List.of("time", "weather", "difficulty", "gamerule", "border").contains(s)) {
                throw new IllegalArgumentException("setting must be time, weather, difficulty, gamerule or border");
            }
            return s;
        }

        @Override
        public Level level(JsonObject args) {
            return List.of("time", "weather").contains(setting(args)) ? Level.COMMAND : Level.DANGEROUS;
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String value = Schema.string(args, "value", "").strip().toLowerCase(Locale.ROOT);
            String dim = dimension(args);
            String command = switch (setting(args)) {
                case "time" -> {
                    String t = TIMES.getOrDefault(value, value);
                    yield t.matches("\\d{1,9}") ? in(dim, "time set " + t) : null;
                }
                case "weather" -> {
                    int minutes = Schema.integer(args, "minutes", 0);
                    yield List.of("clear", "rain", "thunder").contains(value) && minutes >= 0 && minutes <= 1_000_000
                            ? "weather " + value + (minutes > 0 ? " " + minutes * 60 + "s" : "") : null;
                }
                case "difficulty" -> List.of("peaceful", "easy", "normal", "hard").contains(value) ? "difficulty " + value : null;
                case "gamerule" -> {
                    String rule = Schema.string(args, "rule", "").strip();
                    yield rule.matches("[A-Za-z0-9_:.]{1,64}") && value.matches("[a-z0-9_.-]{1,32}")
                            ? "gamerule " + rule + " " + value : null;
                }
                default -> value.matches("\\d{1,9}") ? in(dim, "worldborder set " + value) : null;
            };
            if (command == null) {
                return CompletableFuture.completedFuture(ToolResult.error("value " + value + " is not valid for this setting."));
            }
            return run(command, context);
        }
    }
}
