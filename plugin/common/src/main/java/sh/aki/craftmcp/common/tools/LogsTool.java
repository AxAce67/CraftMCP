package sh.aki.craftmcp.common.tools;

import com.google.gson.JsonObject;
import sh.aki.craftmcp.common.CallContext;
import sh.aki.craftmcp.common.Level;
import sh.aki.craftmcp.common.Schema;
import sh.aki.craftmcp.common.ToolResult;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayDeque;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.CompletableFuture;
import java.util.regex.Pattern;

public final class LogsTool extends SimpleTool {

    private static final Pattern ANSI = Pattern.compile("\u001B\\[[0-9;]*m");
    private static final int MAX_LINES = 1000;

    private final Path latest;

    public LogsTool(Path serverRoot) {
        super("read_logs", Level.READ, "Recent lines of the server log (logs/latest.log). Filter by level to find errors"
                + " and warnings with their stack traces, or by text.", Schema.object()
                .integer("lines", "How many lines, newest last (default 100, at most 1000).", false)
                .string("level", "all (default), warn (warnings and errors) or error.", false)
                .string("contains", "Only lines containing this text (case-insensitive).", false)
                .build());
        this.latest = serverRoot.resolve("logs/latest.log");
    }

    @Override
    public CompletableFuture<ToolResult> call(JsonObject args, CallContext context) {
        int lines = Math.max(1, Math.min(MAX_LINES, Schema.integer(args, "lines", 100)));
        String level = Schema.string(args, "level", "all").toLowerCase(Locale.ROOT);
        String contains = Schema.string(args, "contains", "").toLowerCase(Locale.ROOT);
        if (!List.of("all", "warn", "error").contains(level)) {
            return CompletableFuture.completedFuture(ToolResult.error("level must be all, warn or error"));
        }
        return offMain(() -> {
            // The newest matching lines only: a log can be far larger than the memory.
            ArrayDeque<String> tail = new ArrayDeque<>();
            boolean inTrace = false;
            // Read as SearchLogsTool does: a byte that is not UTF-8 must not keep the rest from being read.
            try (BufferedReader r = new BufferedReader(new InputStreamReader(Files.newInputStream(latest), StandardCharsets.UTF_8))) {
                String raw;
                while ((raw = r.readLine()) != null) {
                    String line = ANSI.matcher(raw).replaceAll("");
                    boolean found = contains.isEmpty() || line.toLowerCase(Locale.ROOT).contains(contains);
                    boolean wanted;
                    if (line.startsWith("[")) {
                        wanted = found && switch (level) {
                            case "error" -> line.contains("ERROR]") || line.contains("SEVERE]");
                            case "warn" -> line.contains("ERROR]") || line.contains("SEVERE]") || line.contains("WARN]");
                            default -> true;
                        };
                        inTrace = wanted;
                    } else {
                        // The lines below a match belong to it: a stack trace.
                        wanted = inTrace || (found && level.equals("all"));
                    }
                    if (wanted) {
                        tail.addLast(line);
                        if (tail.size() > lines) {
                            tail.removeFirst();
                        }
                    }
                }
            } catch (IOException e) {
                return ToolResult.error("Could not read logs/latest.log: " + e.getMessage());
            }
            return ToolResult.ok(tail.isEmpty() ? "No matching log lines." : String.join("\n", tail));
        });
    }
}
