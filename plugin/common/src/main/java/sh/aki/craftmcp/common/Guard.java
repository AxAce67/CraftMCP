package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;

import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Set;
import java.util.concurrent.CompletableFuture;

/** Decides whether a call may run: allowed levels, a rate limit, and approval by a person for dangerous calls. */
public final class Guard {

    /** Asks a person (in game or in the console) to approve a dangerous call. */
    @FunctionalInterface
    public interface Approver {
        CompletableFuture<Boolean> ask(CallContext ctx, Tool tool, JsonObject args);
    }

    private final Set<Level> allowed;
    private final int perMinute;
    private final Approver approver;
    private final AuditLog audit;
    private final Deque<Long> recent = new ArrayDeque<>();

    public Guard(Set<Level> allowed, int perMinute, Approver approver, AuditLog audit) {
        this.allowed = Set.copyOf(allowed);
        this.perMinute = perMinute;
        this.approver = approver;
        this.audit = audit;
    }

    public CompletableFuture<ToolResult> run(Tool tool, JsonObject args, CallContext ctx) {
        Level level;
        try {
            level = tool.level(args);
        } catch (RuntimeException e) {
            return done(ctx, tool, Level.READ, args, "invalid", ToolResult.error("Invalid arguments: " + e.getMessage()));
        }
        if (!allowed.contains(level)) {
            return done(ctx, tool, level, args, "not allowed", ToolResult.error("This needs the '" + level.id()
                    + "' level, which is not enabled on this server. An admin can allow it in plugins/CraftMCP/config.yml"
                    + " (allowed-levels)."));
        }
        if (!takeSlot()) {
            return done(ctx, tool, level, args, "rate limited", ToolResult.error(
                    "Too many calls: at most " + perMinute + " per minute. Wait a little and try again."));
        }
        CompletableFuture<Boolean> approved = level == Level.DANGEROUS
                ? approver.ask(ctx, tool, args)
                : CompletableFuture.completedFuture(true);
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
                audit.record(ctx, tool.name(), level, args, level == Level.DANGEROUS ? "approved" : "run", r);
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
