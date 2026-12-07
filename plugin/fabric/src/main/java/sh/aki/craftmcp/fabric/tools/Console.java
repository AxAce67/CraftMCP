package sh.aki.craftmcp.fabric.tools;

import net.minecraft.commands.CommandSource;
import net.minecraft.commands.CommandSourceStack;
import net.minecraft.network.chat.Component;
import sh.aki.craftmcp.fabric.Server;

import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.concurrent.CompletableFuture;

/** Runs console commands and collects what they print. */
public final class Console {

    private final Server server;

    public Console(Server server) {
        this.server = server;
    }

    public Server server() {
        return server;
    }

    /** What a command printed, and whether it worked (it said so, rather than failing or not being understood). */
    public record Ran(boolean ok, String text) {
    }

    /** The output, joined; after {@code waitMillis} for commands that answer later. */
    public CompletableFuture<Ran> run(String command, long waitMillis) {
        java.util.concurrent.atomic.AtomicBoolean ok = new java.util.concurrent.atomic.AtomicBoolean();
        List<String> output = Collections.synchronizedList(new ArrayList<>());
        CommandSource capture = new CommandSource() {
            @Override
            public void sendSystemMessage(Component message) {
                output.add(message.getString());
            }

            @Override
            public boolean acceptsSuccess() {
                return true;
            }

            @Override
            public boolean acceptsFailure() {
                return true;
            }

            @Override
            public boolean shouldInformAdmins() {
                return true;
            }
        };
        CompletableFuture<Ran> result = new CompletableFuture<>();
        server.queue(() -> {
            try {
                CommandSourceStack source = server.get().createCommandSourceStack().withSource(capture)
                        .withCallback((success, value) -> {
                            if (success) {
                                ok.set(true);
                            }
                        });
                server.get().getCommands().performPrefixedCommand(source, command);
            } catch (RuntimeException e) {
                result.completeExceptionally(e);
                return;
            }
            if (waitMillis <= 0) {
                result.complete(new Ran(ok.get(), String.join("\n", output)));
            } else {
                server.later(() -> result.complete(new Ran(ok.get(), String.join("\n", output))), waitMillis);
            }
        });
        return result;
    }

}
