package sh.aki.craftmcp.common;

import com.google.gson.JsonObject;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.Instant;
import java.util.logging.Logger;

/** Every call, one JSON object per line: when, who, what, at which level and how it ended. */
public final class AuditLog {

    private static final int MAX_VALUE = 2000;

    private final Path file;
    private final Logger log;

    public AuditLog(Path file, Logger log) {
        this.file = file;
        this.log = log;
    }

    public synchronized void record(CallContext ctx, String tool, Level level, JsonObject args, String outcome,
                                    ToolResult result) {
        JsonObject line = new JsonObject();
        line.addProperty("time", Instant.now().toString());
        line.addProperty("client", ctx.client());
        line.addProperty("call", ctx.id());
        line.addProperty("tool", tool);
        line.addProperty("level", level.id());
        String a = args.toString();
        line.addProperty("arguments", a.length() > MAX_VALUE ? a.substring(0, MAX_VALUE) + "…" : a);
        line.addProperty("outcome", outcome);
        if (result != null) {
            line.addProperty("error", result.error());
            String t = result.text();
            line.addProperty("result", t.length() > MAX_VALUE ? t.substring(0, MAX_VALUE) + "…" : t);
        }
        try {
            Files.createDirectories(file.getParent());
            Files.writeString(file, line + "\n", StandardCharsets.UTF_8, StandardOpenOption.CREATE, StandardOpenOption.APPEND);
        } catch (IOException e) {
            log.warning("Could not write the audit log: " + e);
        }
    }
}
