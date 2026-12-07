package sh.aki.craftmcp.fabric.tools;

import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.CommandPolicy;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;
import sh.aki.craftmcp.common.tools.SimpleTool;

import java.util.concurrent.CompletableFuture;
import java.util.logging.Logger;

/** Runs a console command and returns what it printed. Dangerous commands need approval. */
public final class CommandTool extends SimpleTool {

    private final Console console;
    private final CommandPolicy policy;
    private final int outputTicks;
    private final Logger log;

    public CommandTool(Console console, CommandPolicy policy, int outputTicks, Logger log) {
        super("run_command", Level.COMMAND, "Runs a server console command (without the leading slash) and returns"
                + " its output. Commands that hand out power, stop the server or destroy things (op, stop, ban, fill,"
                + " execute, ...) wait for an admin to approve them in game.", Schema.object()
                .string("command", "The command, e.g. \"time set day\" or \"gamerule keep_inventory true\".", true)
                .build());
        this.console = console;
        this.policy = policy;
        this.outputTicks = outputTicks;
        this.log = log;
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
        String command = Schema.string(args, "command", "").strip();
        if (command.startsWith("/") && !command.startsWith("//")) {
            command = command.substring(1);
        }
        String c = command;
        log.info("AI (" + (context == null ? "?" : context.client()) + ") ran: " + c);
        return console.run(c, outputTicks * 50L).handle((ran, e) -> {
            if (e != null) {
                return ToolResult.error("The command failed: " + e.getMessage());
            }
            String text = ran.text().isBlank() ? (ran.ok() ? "Done (no output)." : "The command did not work.") : ran.text();
            return ran.ok() ? ToolResult.ok(text) : ToolResult.error(text);
        });
    }
}
