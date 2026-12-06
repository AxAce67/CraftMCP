package sh.aki.craftmcp.velocity.tools;

import com.google.gson.JsonObject;
import com.velocitypowered.api.command.CommandSource;
import com.velocitypowered.api.permission.Tristate;
import net.kyori.adventure.text.Component;
import net.kyori.adventure.text.serializer.plain.PlainTextComponentSerializer;
import net.kyori.adventure.translation.GlobalTranslator;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.CommandPolicy;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;
import java.util.function.Consumer;

/** Runs a proxy console command and returns what it printed. Dangerous commands need approval in game. */
public final class CommandTool extends SimpleTool {

    /** Where the proxy runs commands: a console-like source that writes down what it is told. */
    public interface Host {
        com.velocitypowered.api.proxy.ProxyServer proxy();

        java.util.logging.Logger log();

        void later(Runnable task, long millis);
    }

    private final Host host;
    private final CommandPolicy policy;
    private final long outputMillis;

    public CommandTool(Host host, CommandPolicy policy, long outputMillis) {
        super("run_command", Level.COMMAND, "Runs a Velocity proxy console command (without the leading slash) and"
                + " returns its output, e.g. \"glist all\" or \"velocity dump\". Commands for a backend server must be run"
                + " on that server (pair it with CraftMCP too). Commands that stop the proxy, move or kick players or"
                + " change permissions wait for an admin to approve them in game.", Schema.object()
                .string("command", "The command, e.g. \"glist all\".", true)
                .build());
        this.host = host;
        this.policy = policy;
        this.outputMillis = outputMillis;
    }

    @Override
    public Level level(JsonObject args) {
        String command = Schema.string(args, "command", "");
        if (command.isBlank()) {
            throw new IllegalArgumentException("command is empty");
        }
        return policy.isDangerous(command) ? Level.DANGEROUS : Level.COMMAND;
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        String command = stripSlash(Schema.string(args, "command", ""));
        List<String> output = Collections.synchronizedList(new ArrayList<>());
        CommandSource source = new Recorder(c -> output.add(PlainTextComponentSerializer.plainText()
                .serialize(GlobalTranslator.render(c, Locale.ENGLISH))));
        CompletableFuture<ToolResult> result = new CompletableFuture<>();
        host.log().info("AI (" + context.client() + ") ran: " + command);
        host.proxy().getCommandManager().executeAsync(source, command).whenComplete((known, error) -> {
            if (error != null) {
                result.complete(ToolResult.error("The command failed: " + error.getMessage()));
                return;
            }
            host.later(() -> {
                String text = String.join("\n", output);
                if (!Boolean.TRUE.equals(known) && text.isBlank()) {
                    result.complete(ToolResult.error("Unknown command: " + command));
                } else {
                    result.complete(ToolResult.ok(text.isBlank() ? "Done (no output)." : text));
                }
            }, outputMillis);
        });
        return result;
    }

    private static String stripSlash(String c) {
        String s = c.strip();
        return s.startsWith("/") ? s.substring(1) : s;
    }

    /** Acts like the console: may do anything, and keeps what it is told. */
    private record Recorder(Consumer<Component> out) implements CommandSource {
        @Override
        public Tristate getPermissionValue(String permission) {
            return Tristate.TRUE;
        }

        @Override
        public void sendMessage(Component message) {
            out.accept(message);
        }
    }
}
