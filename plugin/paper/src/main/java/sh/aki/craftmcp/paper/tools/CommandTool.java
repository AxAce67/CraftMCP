package sh.aki.craftmcp.paper.tools;

import com.google.gson.JsonObject;
import net.kyori.adventure.text.serializer.plain.PlainTextComponentSerializer;
import org.bukkit.Bukkit;
import org.bukkit.command.CommandSender;
import org.bukkit.plugin.Plugin;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.CommandPolicy;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.CompletableFuture;

/** Runs a console command and returns what it printed. Dangerous commands need approval in game. */
public final class CommandTool extends BaseTool {

    private final Plugin plugin;
    private final CommandPolicy policy;
    private final int outputTicks;

    public CommandTool(Plugin plugin, CommandPolicy policy, int outputTicks) {
        super("run_command", Level.COMMAND, "Runs a server console command (without the leading slash) and returns"
                + " its output. Commands that hand out power, stop the server or destroy things (op, stop, ban, fill,"
                + " execute, permission plugins, ...) wait for an admin to approve them in game.", Schema.object()
                .string("command", "The command, e.g. \"time set day\" or \"gamerule keepInventory true\".", true)
                .build());
        this.plugin = plugin;
        this.policy = policy;
        this.outputTicks = outputTicks;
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
        CompletableFuture<ToolResult> result = new CompletableFuture<>();
        sh.aki.craftmcp.paper.Tasks.global(plugin, () -> {
            CommandSender sender = Bukkit.createCommandSender(c -> output.add(PlainTextComponentSerializer.plainText().serialize(c)));
            boolean known;
            try {
                known = Bukkit.dispatchCommand(sender, command);
            } catch (RuntimeException e) {
                result.complete(ToolResult.error("The command failed: " + e.getMessage()));
                return;
            }
            plugin.getLogger().info("AI (" + context.client() + ") ran: " + command);
            sh.aki.craftmcp.paper.Tasks.later(plugin, () -> {
                String text = String.join("\n", output);
                if (!known && text.isBlank()) {
                    result.complete(ToolResult.error("Unknown command: " + command));
                } else {
                    result.complete(ToolResult.ok(text.isBlank() ? "Done (no output)." : text));
                }
            }, outputTicks);
        });
        return result;
    }

    private static String stripSlash(String c) {
        String s = c.strip();
        return s.startsWith("/") && !s.startsWith("//") ? s.substring(1) : s;
    }
}
