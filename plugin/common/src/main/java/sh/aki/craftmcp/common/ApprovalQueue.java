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
                          CompletableFuture<Boolean> answer, String preview) {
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
        String preview = null;
        try {
            preview = tool.preview(args);
        } catch (RuntimeException e) {
            log("could not prepare the preview of " + tool.name() + ": " + e.getMessage());
        }
        if (preview != null && preview.length() > MAX_PREVIEW) {
            preview = preview.substring(0, MAX_PREVIEW) + "\n…";
        }
        String summary = tool.name() + " " + summary(tool.schema(), args) + changes(preview);
        int timeout = timeoutSeconds();
        String id;
        Pending candidate;
        int start = Integer.parseInt(nextId());
        int attempts = 0;
        do {
            if (attempts == 9000) {
                log("All approval numbers are in use");
                return CompletableFuture.completedFuture(false);
            }
            id = Integer.toString(1000 + (start - 1000 + attempts++) % 9000);
            candidate = new Pending(id, ctx.client(), tool.name(), summary, System.currentTimeMillis() + timeout * 1000L,
                    new CompletableFuture<>(), preview);
        } while (pending.putIfAbsent(id, candidate) != null);
        Pending p = candidate;
        announce(id, ctx.client(), summary, timeout);
        RelayClient r = relay;
        if (r != null) {
            r.approvalOpened(p);
        }
        String key = id;
        later(() -> {
            if (pending.remove(key, p) && p.answer().complete(false)) {
                broadcast("approval.expired", key, p.summary());
                closed(key, "expired", "");
            }
        }, timeout * 1000L);
        return p.answer();
    }

    /** Previews longer than this are cut (a 512 KB file changed everywhere would be twice that). */
    static final int MAX_PREVIEW = 64 * 1024;

    /** " (+3 -1 lines)" for a diff, or nothing. */
    static String changes(String preview) {
        if (preview == null || preview.isEmpty()) {
            return "";
        }
        long added = preview.lines().filter(l -> l.startsWith("+")).count();
        long removed = preview.lines().filter(l -> l.startsWith("-")).count();
        return " (+" + added + " -" + removed + " lines)";
    }

    private static final int MAX_COMMAND = 300;
    private static final int MAX_VALUE = 80;

    /**
     * What the call does, short enough for chat. Every argument is there, in the order of the tool's schema: the AI
     * writes them, and none may push another out of sight. A file's content is only counted (the preview shows it).
     */
    static String summary(JsonObject schema, JsonObject args) {
        List<String> names = schema.has("properties")
                ? new ArrayList<>(schema.getAsJsonObject("properties").keySet()) : new ArrayList<>();
        String main = "";
        if (names.contains("command") && args.has("command")) {
            main = shown(CommandPolicy.clean(text(args, "command")), MAX_COMMAND);
            names.remove("command");
        } else if (names.contains("path") && args.has("path")) {
            main = shown(text(args, "path"), MAX_COMMAND);
            names.remove("path");
            names.remove("content");
            if (names.remove("id") && args.has("id")) {
                main += " <- backup " + shown(text(args, "id"), MAX_VALUE);
            }
        }
        List<String> others = new ArrayList<>();
        for (String name : names) {
            if (args.has(name)) {
                others.add(name + ": " + (name.equals("content") ? "<" + text(args, name).length() + " characters>"
                        : shown(text(args, name), MAX_VALUE)));
            }
        }
        String rest = String.join(", ", others);
        return main.isEmpty() ? rest : rest.isEmpty() ? main : main + " (" + rest + ")";
    }

    private static String text(JsonObject args, String name) {
        return args.get(name).isJsonPrimitive() ? args.get(name).getAsString() : args.get(name).toString();
    }

    /** On one line, without colours or characters that cannot be seen, and saying so when it is cut. */
    static String shown(String s, int max) {
        String line = s.replaceAll("[\\s\\p{Z}\\p{Cntrl}\\p{Cf}]+", " ").replace('\u00a7', '&').strip();
        return line.length() <= max ? line : line.substring(0, max) + "… (" + (line.length() - max) + " more characters)";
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
        if (System.currentTimeMillis() >= p.expiresAt()) {
            p.answer().complete(false);
            broadcast("approval.expired", id, p.summary());
            closed(id, "expired", "");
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
            if (pending.remove(p.id(), p)) {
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

    String nextId() {
        return Integer.toString(ThreadLocalRandom.current().nextInt(1000, 10000));
    }
}
