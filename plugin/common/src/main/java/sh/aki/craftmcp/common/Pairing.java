package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;
import com.google.gson.JsonParser;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.WebSocket;
import java.time.Duration;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.atomic.AtomicBoolean;

/**
 * Pairs this server with an account on a hosted relay: asks for a code, which the owner confirms on the website,
 * and receives the server's own token (see docs/protocol.md).
 */
public final class Pairing implements WebSocket.Listener {

    public interface Listener {
        void code(String code, String url, int expiresInSeconds);

        void paired(String token, String name, String account);

        void failed(String message);
    }

    private final RelayClient.ServerInfo info;
    private final Listener listener;
    private final StringBuilder partial = new StringBuilder();
    private final AtomicBoolean finished = new AtomicBoolean();
    private volatile WebSocket socket;

    private Pairing(RelayClient.ServerInfo info, Listener listener) {
        this.info = info;
        this.listener = listener;
    }

    /** The pairing address that belongs to an agent address: same host, path /pair. */
    public static URI pairUri(URI agentUri) {
        return agentUri.resolve("/pair");
    }

    public static Pairing start(URI agentUri, RelayClient.ServerInfo info, Listener listener) {
        Pairing p = new Pairing(info, listener);
        HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(10)).build()
                .newWebSocketBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .buildAsync(pairUri(agentUri), p)
                .whenComplete((ws, error) -> {
                    if (error != null) {
                        Throwable cause = error.getCause() != null ? error.getCause() : error;
                        p.finish(() -> listener.failed(cause.getMessage() == null ? cause.toString() : cause.getMessage()));
                    }
                });
        return p;
    }

    public void cancel() {
        WebSocket ws = socket;
        if (finished.compareAndSet(false, true) && ws != null) {
            ws.sendClose(WebSocket.NORMAL_CLOSURE, "cancelled");
        }
    }

    @Override
    public void onOpen(WebSocket ws) {
        socket = ws;
        JsonObject msg = new JsonObject();
        msg.addProperty("type", "pair");
        msg.addProperty("protocol", RelayClient.PROTOCOL);
        JsonObject server = new JsonObject();
        server.addProperty("name", info.name());
        server.addProperty("platform", info.platform());
        server.addProperty("version", info.version());
        server.addProperty("plugin", info.plugin());
        msg.add("server", server);
        ws.sendText(msg.toString(), true);
        ws.request(1);
    }

    @Override
    public CompletionStage<?> onText(WebSocket ws, CharSequence data, boolean last) {
        partial.append(data);
        if (last) {
            String text = partial.toString();
            partial.setLength(0);
            handle(text);
        }
        ws.request(1);
        return null;
    }

    private void handle(String text) {
        JsonObject m;
        try {
            m = JsonParser.parseString(text).getAsJsonObject();
        } catch (RuntimeException e) {
            return;
        }
        String type = m.has("type") ? m.get("type").getAsString() : "";
        switch (type) {
            case "pair_code" -> {
                if (!finished.get()) {
                    listener.code(m.get("code").getAsString(), m.get("url").getAsString(),
                            m.has("expiresIn") ? m.get("expiresIn").getAsInt() : 600);
                }
            }
            case "paired" -> finish(() -> listener.paired(m.get("token").getAsString(), m.get("name").getAsString(),
                    m.has("account") ? m.get("account").getAsString() : ""));
            case "error" -> finish(() -> listener.failed(m.has("message") ? m.get("message").getAsString() : "error"));
            default -> {
            }
        }
    }

    @Override
    public CompletionStage<?> onClose(WebSocket ws, int status, String reason) {
        finish(() -> listener.failed("closed: " + (reason.isEmpty() ? status : reason)));
        return null;
    }

    @Override
    public void onError(WebSocket ws, Throwable error) {
        finish(() -> listener.failed(error.getMessage() == null ? error.toString() : error.getMessage()));
    }

    private void finish(Runnable report) {
        if (finished.compareAndSet(false, true)) {
            report.run();
        }
    }
}
