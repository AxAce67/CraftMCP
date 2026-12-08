package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Dangerous AI actions wait here until someone answers: in game, in the console, or on the CraftMCP dashboard
 * (through the relay). Nobody answering in time counts as no. Each platform shows the requests its own way.
 */
public abstract class ApprovalQueue implements Guard.Approver {

    /** One waiting request. */
    public record Pending(String id, String client, String tool, String summary, long expiresAt,
                          CompletableFuture<Boolean> answer) {
    }

    private final Map<String, Pending> pending = new ConcurrentHashMap<>();
    private volatile RelayClient relay;

    /** How long a request waits. */
    protected abstract int timeoutSeconds();

    /** Runs a task later, on the platform's scheduler. */
    protected abstract void later(Runnable task, long millis);

    /** Tells the people who may answer (in game and in the console) about a new request. */
    protected abstract void announce(String id, String client, String summary, int timeoutSeconds);

    /** Tells the same people a message from the language files. */
    protected abstract void broadcast(String key, Object... args);

    protected abstract void log(String line);

    /** Requests are also sent to the relay, so they can be answered on the dashboard. */
    public void attach(RelayClient relay) {
        this.relay = relay;
    }

    @Override
    public CompletableFuture<Boolean> ask(CallContext ctx, Tool tool, JsonObject args) {
        String id;
        do {
            id = Integer.toString(ThreadLocalRandom.current().nextInt(1000, 10000));
        } while (pending.containsKey(id));
        String summary = tool.name() + " " + summary(args);
        int timeout = timeoutSeconds();
        Pending p = new Pending(id, ctx.client(), tool.name(), summary, System.currentTimeMillis() + timeout * 1000L,
                new CompletableFuture<>());
        pending.put(id, p);
        announce(id, ctx.client(), summary, timeout);
        RelayClient r = relay;
        if (r != null) {
            r.approvalOpened(p);
        }
        String key = id;
        later(() -> {
            Pending gone = pending.remove(key);
            if (gone != null && gone.answer().complete(false)) {
                broadcast("approval.expired", key, gone.summary());
                closed(key, "expired", "");
            }
        }, timeout * 1000L);
        return p.answer();
    }

    /** What the call does, short enough for chat: the command, or the arguments without a file's whole content. */
    static String summary(JsonObject args) {
        if (args.has("command")) {
            return args.get("command").getAsString();
        }
        JsonObject shown = args.deepCopy();
        if (shown.has("content") && shown.get("content").isJsonPrimitive()) {
            shown.addProperty("content", "<" + shown.get("content").getAsString().length() + " characters>");
        }
        String s = shown.toString();
        return s.length() > 300 ? s.substring(0, 300) + "…" : s;
    }

    /**
     * Answers a request.
     * @param by who answered, for the log and the message to the others
     * @return false when there is no such request (already answered or expired)
     */
    public boolean answer(String id, boolean yes, String by) {
        Pending p = pending.remove(id);
        if (p == null) {
            return false;
        }
        p.answer().complete(yes);
        log(by + (yes ? " approved " : " denied ") + "AI action " + id + ": " + p.summary());
        broadcast(yes ? "approval.approved" : "approval.denied", by, p.summary());
        closed(id, yes ? "approved" : "denied", by);
        return true;
    }

    /** Requests still waiting, to send again after reconnecting to the relay. */
    public List<Pending> waiting() {
        return new ArrayList<>(pending.values());
    }

    public void denyAll() {
        for (Pending p : waiting()) {
            if (pending.remove(p.id()) != null) {
                p.answer().complete(false);
                closed(p.id(), "cancelled", "");
            }
        }
    }

    private void closed(String id, String outcome, String by) {
        RelayClient r = relay;
        if (r != null) {
            r.approvalClosed(id, outcome, by);
        }
    }
}
