package sh.aki.craftmcp.common;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;
import java.util.function.Function;
import java.util.logging.Logger;
import java.util.stream.Collectors;

/**
 * The connection from a server plugin to the relay (see docs/protocol.md). Reconnects by itself; every call is
 * passed through the guard and answered with exactly one result.
 */
public final class RelayClient implements WebSocket.Listener {

    public static final int PROTOCOL = 1;

    /** @param allowed the levels this server allows, shown to the owner (the guard enforces them) */
    public record ServerInfo(String name, String platform, String version, String plugin) {
    }

    private final URI uri;
    private final String token;
    private final ServerInfo info;
    private final Map<String, Tool> tools;
    private final Guard guard;
    private final Logger log;
    private final ScheduledExecutorService timer = Executors.newSingleThreadScheduledExecutor(r -> {
        Thread t = new Thread(r, "CraftMCP-relay");
        t.setDaemon(true);
        return t;
    });
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build();
    private final StringBuilder partial = new StringBuilder();

    private volatile WebSocket socket;
    private volatile boolean ready;
    private volatile boolean stopped;
    private volatile String lastError = "";
    private CompletableFuture<?> sending = CompletableFuture.completedFuture(null);
    private long backoffMs = 1000;

    private volatile ApprovalQueue approvals;
    /** The relay said it shows approval requests on the dashboard. */
    private volatile boolean remoteApprovals;

    public RelayClient(URI uri, String token, ServerInfo info, List<Tool> tools, Guard guard, Logger log) {
        this.uri = uri;
        this.token = token;
        this.info = info;
        this.tools = tools.stream().collect(Collectors.toMap(Tool::name, Function.identity()));
        this.guard = guard;
        this.log = log;
    }

    /** Lets the dashboard answer approval requests (when the relay supports it). */
    public RelayClient withApprovals(ApprovalQueue queue) {
        this.approvals = queue;
        queue.attach(this);
        return this;
    }

    public void start() {
        timer.execute(this::connect);
        timer.scheduleAtFixedRate(() -> {
            if (ready) {
                send(json("ping"));
            }
        }, 30, 30, TimeUnit.SECONDS);
    }

    public void stop() {
        stopped = true;
        WebSocket ws = socket;
        if (ws != null) {
            ws.sendClose(WebSocket.NORMAL_CLOSURE, "server stopping");
        }
        timer.shutdownNow();
    }

    public boolean isConnected() {
        return ready;
    }

    public String lastError() {
        return lastError;
    }

    private void connect() {
        if (stopped) {
            return;
        }
        http.newWebSocketBuilder()
                .header("Authorization", "Bearer " + token)
                .connectTimeout(Duration.ofSeconds(10))
                .buildAsync(uri, this)
                .whenComplete((ws, error) -> {
                    if (error != null) {
                        failed(error.getCause() != null ? error.getCause() : error);
                    }
                });
    }

    private void failed(Throwable error) {
        ready = false;
        socket = null;
        String message = error.getMessage() == null ? error.getClass().getSimpleName() : error.getMessage();
        if (!message.equals(lastError)) {
            log.warning("CraftMCP relay " + uri + ": " + message + " (retrying)");
        }
        lastError = message;
        retry();
    }

    private void retry() {
        if (stopped) {
            return;
        }
        long delay = backoffMs;
        backoffMs = Math.min(backoffMs * 2, 60_000);
        timer.schedule(this::connect, delay, TimeUnit.MILLISECONDS);
    }

    @Override
    public void onOpen(WebSocket ws) {
        socket = ws;
        partial.setLength(0); // a message the last connection did not finish
        JsonObject hello = json("hello");
        hello.addProperty("protocol", PROTOCOL);
        JsonObject server = new JsonObject();
        server.addProperty("name", info.name());
        server.addProperty("platform", info.platform());
        server.addProperty("version", info.version());
        server.addProperty("plugin", info.plugin());
        JsonArray allowed = new JsonArray();
        guard.mode().levels().forEach(allowed::add);
        server.add("allowed", allowed);
        server.addProperty("mode", guard.mode().id());
        server.addProperty("maxMode", guard.max().id());
        hello.add("server", server);
        JsonArray list = new JsonArray();
        for (Tool t : tools.values()) {
            JsonObject o = new JsonObject();
            o.addProperty("name", t.name());
            o.addProperty("description", t.description());
            o.add("inputSchema", t.schema());
            o.addProperty("level", t.level().id());
            list.add(o);
        }
        hello.add("tools", list);
        send(hello);
        ws.request(1);
    }

    @Override
    public CompletionStage<?> onText(WebSocket ws, CharSequence data, boolean last) {
        partial.append(data);
        if (last) {
            String text = partial.toString();
            partial.setLength(0);
            try {
                handle(JsonParser.parseString(text).getAsJsonObject());
            } catch (RuntimeException e) {
                log.warning("CraftMCP: bad message from the relay: " + e.getMessage());
            }
        }
        ws.request(1);
        return null;
    }

    private void handle(JsonObject msg) {
        String type = msg.has("type") ? msg.get("type").getAsString() : "";
        switch (type) {
            case "hello_ok" -> {
                ready = true;
                // The mode chosen on the dashboard, if any (older relays send none: config.yml's applies).
                Mode chosen = msg.has("mode") ? modeOf(msg.get("mode").getAsString()) : null;
                guard.choose(chosen);
                remoteApprovals = msg.has("features") && msg.get("features").isJsonArray()
                        && msg.getAsJsonArray("features").contains(new com.google.gson.JsonPrimitive("approvals"));
                ApprovalQueue queue = approvals;
                if (remoteApprovals && queue != null) {
                    queue.waiting().forEach(this::approvalOpened);
                }
                backoffMs = 1000;
                lastError = "";
                log.info("CraftMCP connected to the relay as " + info.name() + " (" + tools.size() + " tools)");
            }
            case "error" -> {
                lastError = msg.has("message") ? msg.get("message").getAsString() : "error";
                log.warning("CraftMCP relay refused the connection: " + lastError);
            }
            case "ping" -> send(json("pong"));
            case "mode" -> {
                Mode chosen = msg.has("mode") && !msg.get("mode").isJsonNull() ? modeOf(msg.get("mode").getAsString()) : null;
                Mode now = guard.choose(chosen);
                log.info("CraftMCP mode is now " + now.id() + " (chosen on the dashboard)");
                JsonObject ok = json("mode_ok");
                ok.addProperty("mode", now.id());
                ok.addProperty("maxMode", guard.max().id());
                send(ok);
            }
            case "call" -> call(msg);
            case "approval_answer" -> {
                ApprovalQueue queue = approvals;
                if (queue != null && msg.has("id") && msg.has("approve")) {
                    String by = msg.has("by") ? msg.get("by").getAsString() : "dashboard";
                    queue.answer(msg.get("id").getAsString(), msg.get("approve").getAsBoolean(), by + " (dashboard)");
                }
            }
            default -> {
            }
        }
    }

    private void call(JsonObject msg) {
        String id = msg.get("id").getAsString();
        String name = msg.has("tool") ? msg.get("tool").getAsString() : "";
        JsonObject args = msg.has("arguments") && msg.get("arguments").isJsonObject()
                ? msg.getAsJsonObject("arguments") : new JsonObject();
        String client = msg.has("client") ? msg.get("client").getAsString() : "unknown";
        Tool tool = tools.get(name);
        CompletableFuture<ToolResult> result = tool == null
                ? CompletableFuture.completedFuture(ToolResult.error("Unknown tool " + name))
                : guard.run(tool, args, new CallContext(id, client));
        result.whenComplete((r, error) -> {
            ToolResult out = error != null ? ToolResult.error("Failed: " + error.getMessage()) : r;
            JsonObject reply = json("result");
            reply.addProperty("id", id);
            reply.addProperty("isError", out.error());
            reply.addProperty("text", out.text());
            send(reply);
        });
    }

    /** The mode in effect and the highest the dashboard may choose, for /craftmcp status. */
    public String modeText() {
        return guard.mode().id() + " (max " + guard.max().id() + ")";
    }

    private static Mode modeOf(String s) {
        try {
            return Mode.parse(s);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    /** Shows a waiting approval on the dashboard. */
    void approvalOpened(ApprovalQueue.Pending p) {
        if (!remoteApprovals || !ready) {
            return;
        }
        JsonObject o = json("approval");
        o.addProperty("id", p.id());
        o.addProperty("client", p.client());
        o.addProperty("tool", p.tool());
        o.addProperty("summary", p.summary());
        o.addProperty("expiresAt", p.expiresAt());
        if (p.preview() != null && !p.preview().isEmpty()) {
            o.addProperty("preview", p.preview());
        }
        send(o);
    }

    /** Removes it from the dashboard: approved, denied, expired or cancelled. */
    void approvalClosed(String id, String outcome, String by) {
        if (!remoteApprovals || !ready) {
            return;
        }
        JsonObject o = json("approval_closed");
        o.addProperty("id", id);
        o.addProperty("outcome", outcome);
        o.addProperty("by", by);
        send(o);
    }

    private synchronized void send(JsonObject msg) {
        WebSocket ws = socket;
        if (ws == null) {
            return;
        }
        String text = msg.toString();
        sending = sending.handle((v, e) -> null).thenCompose(v -> ws.sendText(text, true));
    }

    @Override
    public CompletionStage<?> onClose(WebSocket ws, int status, String reason) {
        ready = false;
        remoteApprovals = false;
        socket = null;
        if (!stopped) {
            lastError = "closed: " + (reason.isEmpty() ? status : reason);
            log.warning("CraftMCP relay connection closed (" + (reason.isEmpty() ? status : reason) + "), reconnecting");
            retry();
        }
        return null;
    }

    @Override
    public void onError(WebSocket ws, Throwable error) {
        failed(error);
    }

    private static JsonObject json(String type) {
        JsonObject o = new JsonObject();
        o.addProperty("type", type);
        return o;
    }
}
