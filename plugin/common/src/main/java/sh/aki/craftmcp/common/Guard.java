package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.concurrent.CompletableFuture;

/**
 * Decides whether a call may run: the server's mode (what the AI may do and what waits for approval), a rate limit,
 * and approval by a person. The mode can be changed from the dashboard while running, never above {@code max}.
 */
public final class Guard {

    /** Asks a person (in game or in the console) to approve a dangerous call. */
    @FunctionalInterface
    public interface Approver {
        CompletableFuture<Boolean> ask(CallContext ctx, Tool tool, JsonObject args);
    }

    private final Mode local;
    private final Mode max;
    private volatile Mode remote;
    private final int perMinute;
    private final Approver approver;
    private final AuditLog audit;
    private final Deque<Long> recent = new ArrayDeque<>();

    /**
     * @param local the mode from config.yml, used until the relay says otherwise
     * @param max   the highest mode the dashboard may choose
     */
    public Guard(Mode local, Mode max, int perMinute, Approver approver, AuditLog audit) {
        this.local = local;
        this.max = local.compareTo(max) > 0 ? local : max;
        this.perMinute = perMinute;
        this.approver = approver;
        this.audit = audit;
    }

    /** The mode in effect now. */
    public Mode mode() {
        Mode r = remote;
        return r == null ? local : r.atMost(max);
    }

    /** The highest mode the dashboard may choose. */
    public Mode max() {
        return max;
    }

    /**
     * The mode chosen on the dashboard; null goes back to config.yml's.
     * @return the mode in effect, which is never above {@link #max()}
     */
    public Mode choose(Mode chosen) {
        remote = chosen;
        return mode();
    }

    public CompletableFuture<ToolResult> run(Tool tool, JsonObject given, CallContext ctx) {
        Mode mode = mode();
        Level level;
        JsonObject args = given;
        try {
            args = Schema.checked(tool.schema(), given);
            level = tool.level(args);
        } catch (RuntimeException e) {
            return done(ctx, tool, Level.READ, args, "invalid", ToolResult.error("Invalid arguments: " + e.getMessage()));
        }
        return run(tool, args, ctx, mode, level);
    }

    private CompletableFuture<ToolResult> run(Tool tool, JsonObject args, CallContext ctx, Mode mode, Level level) {
        if (!mode.allows(level)) {
            return done(ctx, tool, level, args, "not allowed", ToolResult.error("This server is in the '" + mode.id()
                    + "' mode, where the AI may only look. The owner can choose another mode for the server on the"
                    + " CraftMCP dashboard. Nothing was changed."));
        }
        if (!takeSlot()) {
            return done(ctx, tool, level, args, "rate limited", ToolResult.error(
                    "Too many calls: at most " + perMinute + " per minute. Wait a little and try again."));
        }
        boolean ask = mode.needsApproval(level);
        CompletableFuture<Boolean> approved = ask ? approver.ask(ctx, tool, args) : CompletableFuture.completedFuture(true);
        return approved.thenCompose(ok -> {
            if (!ok) {
                return done(ctx, tool, level, args, "denied", ToolResult.error(
                        "An admin did not approve this, or nobody answered in time. Nothing was changed."));
            }
            CompletableFuture<ToolResult> call;
            try {
                call = tool.call(args, ctx);
            } catch (RuntimeException e) {
                call = CompletableFuture.failedFuture(e);
            }
            return call.handle((result, error) -> {
                ToolResult r = error != null ? ToolResult.error("Failed: " + rootMessage(error)) : result;
                audit.record(ctx, tool.name(), level, args, ask ? "approved" : "run", r);
                return r;
            });
        });
    }

    private CompletableFuture<ToolResult> done(CallContext ctx, Tool tool, Level level, JsonObject args, String outcome,
                                               ToolResult result) {
        audit.record(ctx, tool.name(), level, args, outcome, result);
        return CompletableFuture.completedFuture(result);
    }

    private synchronized boolean takeSlot() {
        long now = System.currentTimeMillis();
        while (!recent.isEmpty() && now - recent.peekFirst() > 60_000) {
            recent.pollFirst();
        }
        if (recent.size() >= perMinute) {
            return false;
        }
        recent.addLast(now);
        return true;
    }

    private static String rootMessage(Throwable t) {
        while (t.getCause() != null) {
            t = t.getCause();
        }
        return t.getMessage() == null ? t.getClass().getSimpleName() : t.getMessage();
    }
}
