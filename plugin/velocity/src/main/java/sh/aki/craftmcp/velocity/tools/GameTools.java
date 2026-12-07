package sh.aki.craftmcp.velocity.tools;

import com.google.gson.JsonObject;
import com.velocitypowered.api.proxy.Player;
import com.velocitypowered.api.proxy.ProxyServer;
import com.velocitypowered.api.proxy.server.RegisteredServer;
import net.kyori.adventure.text.Component;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.Tool;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CompletableFuture;
import java.util.logging.Logger;

/** Messages, moving players between servers and kicks, as their own tools so an approval says plainly what happens. */
public final class GameTools {

    private final ProxyServer proxy;
    private final Logger log;

    public GameTools(ProxyServer proxy, Logger log) {
        this.proxy = proxy;
        this.log = log;
    }

    public List<Tool> tools() {
        return List.of(new Message(), new Send(), new Kick());
    }

    private static String source(CallContext context) {
        return "CraftMCP (" + (context == null ? "AI" : context.client()) + ")";
    }

    private static CompletableFuture<ToolResult> done(ToolResult r) {
        return CompletableFuture.completedFuture(r);
    }

    private List<Player> on(String server) {
        return proxy.getAllPlayers().stream().filter(p -> p.getCurrentServer()
                .map(c -> c.getServerInfo().getName().equalsIgnoreCase(server)).orElse(false)).toList();
    }

    private final class Message extends SimpleTool {
        Message() {
            super("message_players", Level.COMMAND, "Sends a chat message to every player on the proxy, to the players"
                    + " of one server, or to one player.", Schema.object()
                    .string("text", "The message (plain text).", true)
                    .string("player", "Only this player.", false)
                    .string("backend", "Only the players on this backend server.", false)
                    .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String text = Schema.string(args, "text", "").strip();
            if (text.isEmpty() || text.length() > 500) {
                return done(ToolResult.error("text must be 1 to 500 characters"));
            }
            String player = Schema.string(args, "player", "").strip();
            String server = Schema.string(args, "backend", "").strip();
            Component c = Component.text(text);
            if (!player.isEmpty()) {
                Optional<Player> p = proxy.getPlayer(player);
                if (p.isEmpty()) {
                    return done(ToolResult.error(player + " is not online."));
                }
                p.get().sendMessage(c);
                return done(ToolResult.ok("Sent to " + p.get().getUsername() + "."));
            }
            if (!server.isEmpty()) {
                if (proxy.getServer(server).isEmpty()) {
                    return done(ToolResult.error("There is no server named " + server + "."));
                }
                List<Player> to = on(server);
                to.forEach(p -> p.sendMessage(c));
                return done(ToolResult.ok("Sent to " + to.size() + " players on " + server + "."));
            }
            proxy.sendMessage(c);
            return done(ToolResult.ok("Sent to " + proxy.getPlayerCount() + " players online."));
        }
    }

    private final class Send extends SimpleTool {
        Send() {
            super("send_players", Level.DANGEROUS, "Moves a player, or every player of one server, to another backend"
                    + " server (e.g. before restarting a server). One player is the command level; a whole server"
                    + " needs approval.", Schema.object()
                    .string("to", "The server to send them to.", true)
                    .string("player", "This player.", false)
                    .string("from", "Or every player on this server.", false)
                    .build());
        }

        @Override
        public Level level(JsonObject args) {
            return Schema.string(args, "from", "").isBlank() ? Level.COMMAND : Level.DANGEROUS;
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String to = Schema.string(args, "to", "").strip();
            String player = Schema.string(args, "player", "").strip();
            String from = Schema.string(args, "from", "").strip();
            if (player.isEmpty() == from.isEmpty()) {
                return done(ToolResult.error("Give either player or from."));
            }
            Optional<RegisteredServer> target = proxy.getServer(to);
            if (target.isEmpty()) {
                return done(ToolResult.error("There is no server named " + to + "."));
            }
            List<Player> who;
            if (!player.isEmpty()) {
                Optional<Player> p = proxy.getPlayer(player);
                if (p.isEmpty()) {
                    return done(ToolResult.error(player + " is not online."));
                }
                who = List.of(p.get());
            } else {
                if (proxy.getServer(from).isEmpty()) {
                    return done(ToolResult.error("There is no server named " + from + "."));
                }
                who = on(from);
                if (who.isEmpty()) {
                    return done(ToolResult.ok("Nobody is on " + from + "."));
                }
            }
            List<CompletableFuture<String>> results = new ArrayList<>();
            for (Player p : who) {
                results.add(p.createConnectionRequest(target.get()).connect().handle((r, e) -> {
                    if (e != null) {
                        return p.getUsername() + ": " + e.getMessage();
                    }
                    return r.isSuccessful() ? null : p.getUsername() + ": " + r.getStatus().name().toLowerCase()
                            + r.getReasonComponent().map(c -> " (" + net.kyori.adventure.text.serializer.plain
                            .PlainTextComponentSerializer.plainText().serialize(c) + ")").orElse("");
                }));
            }
            return CompletableFuture.allOf(results.toArray(CompletableFuture[]::new)).thenApply(v -> {
                List<String> failed = results.stream().map(CompletableFuture::join).filter(f -> f != null).toList();
                int moved = who.size() - failed.size();
                log.info(source(context) + " sent " + moved + " players to " + to);
                String text = "Sent " + moved + " of " + who.size() + " players to " + to + "."
                        + (failed.isEmpty() ? "" : " Not moved: " + String.join("; ", failed));
                return moved == 0 ? ToolResult.error(text) : ToolResult.ok(text);
            });
        }
    }

    private final class Kick extends SimpleTool {
        Kick() {
            super("kick_player", Level.DANGEROUS, "Disconnects a player from the proxy, with a reason they see."
                    + " For bans, use the ban plugin's commands through run_command.", Schema.object()
                    .string("player", "The player.", true)
                    .string("reason", "Shown to the player.", false)
                    .build());
        }

        @Override
        public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
            String player = Schema.string(args, "player", "").strip();
            String reason = Schema.string(args, "reason", "").strip();
            Optional<Player> p = proxy.getPlayer(player);
            if (p.isEmpty()) {
                return done(ToolResult.error(player + " is not online."));
            }
            p.get().disconnect(Component.text(reason.isEmpty() ? "Kicked" : reason));
            log.info(source(context) + " kicked " + p.get().getUsername() + ": " + reason);
            return done(ToolResult.ok("Kicked " + p.get().getUsername() + "."));
        }
    }
}
